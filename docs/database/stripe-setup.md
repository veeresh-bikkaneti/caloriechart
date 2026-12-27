# Stripe Integration Setup - NutriTrack MVP

## Overview

NutriTrack uses Stripe to manage subscription payments. This guide covers:

1. **Stripe Product & Price Setup** (one-time in Stripe dashboard)
2. **Webhook Configuration** (Firebase Cloud Functions)
3. **Customer Lifecycle** (signup → upgrade → cancel)
4. **Environment Variables** (.env.local)
5. **Testing Checklist** (before going live)

---

## Part 1: Stripe Dashboard Setup

### 1.1 Create Products

Navigate to [Stripe Dashboard → Products](https://dashboard.stripe.com/products)

#### Product 1: Free Tier (Optional)
- **Name**: "NutriTrack Free"
- **Type**: Service
- **ID** (for reference): `prod_free` (not used in Stripe, just for docs)
- **Prices**: No price (free tier has no Stripe product)

#### Product 2: Premium Subscription
- **Name**: "NutriTrack Premium"
- **Type**: Service
- **Description**: "Unlimited meal logging, vision scanning, advanced analytics"
- **Pricing**:
  - **Price**: $14.99
  - **Billing Period**: Monthly (recurring)
  - **Currency**: USD
  - **ID**: Copy this `price_...` ID to `NEXT_PUBLIC_STRIPE_PRICE_ID`

**Stripe IDs to Save**:
```
NEXT_PUBLIC_STRIPE_PRICE_ID = price_1Qs...xxx (Monthly recurring)
STRIPE_SECRET_KEY = sk_test_...xxx (for development)
```

### 1.2 Setup Webhooks

Navigate to [Stripe Dashboard → Developers → Webhooks](https://dashboard.stripe.com/webhooks)

**Create Webhook Endpoint**:
- **Endpoint URL**: `https://your-domain.com/api/webhooks/stripe`
- **Events to Listen For**:
  - `customer.subscription.created`
  - `customer.subscription.updated`
  - `customer.subscription.deleted`
  - `invoice.payment_succeeded`
  - `invoice.payment_failed`

**Copy Webhook Signing Secret**:
- Save to `STRIPE_WEBHOOK_SECRET = whsec_...xxx`

For **local development** (testing webhooks):
```bash
# Install Stripe CLI
brew install stripe/stripe-cli/stripe  # macOS
# or download from https://stripe.com/docs/stripe-cli

# Login to Stripe account
stripe login

# Forward webhook events to local server
stripe listen --forward-to localhost:3000/api/webhooks/stripe

# This will output a signing secret (use in .env.local)
stripe listen  # Re-run to get the secret again
```

---

## Part 2: Firebase Cloud Functions

Cloud Functions handle webhooks and update Firebase RTDB when Stripe events occur.

### 2.1 Webhook Handler Function

**File**: `backend/functions/src/webhooks/stripe-webhook.ts`

```typescript
import * as functions from 'firebase-functions';
import * as admin from 'firebase-admin';
import Stripe from 'stripe';

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: '2024-06-20',
});

const db = admin.database();

/**
 * Stripe webhook handler
 * Processes subscription events and updates Firebase RTDB
 */
export const stripeWebhook = functions.https.onRequest(async (req, res) => {
  // Only accept POST
  if (req.method !== 'POST') {
    res.status(405).send('Method Not Allowed');
    return;
  }

  const sig = req.headers['stripe-signature'] as string;
  let event: Stripe.Event;

  try {
    // Verify webhook signature
    event = stripe.webhooks.constructEvent(
      req.rawBody,
      sig,
      process.env.STRIPE_WEBHOOK_SECRET!,
    );
  } catch (err) {
    console.error('Webhook signature verification failed:', err);
    res.status(400).send(`Webhook Error: ${(err as Error).message}`);
    return;
  }

  try {
    switch (event.type) {
      case 'customer.subscription.created':
      case 'customer.subscription.updated':
        await handleSubscriptionUpdated(event.data.object as Stripe.Subscription);
        break;

      case 'customer.subscription.deleted':
        await handleSubscriptionDeleted(event.data.object as Stripe.Subscription);
        break;

      case 'invoice.payment_succeeded':
        await handlePaymentSucceeded(event.data.object as Stripe.Invoice);
        break;

      case 'invoice.payment_failed':
        await handlePaymentFailed(event.data.object as Stripe.Invoice);
        break;

      default:
        console.log(`Unhandled event type: ${event.type}`);
    }

    res.status(200).json({ received: true });
  } catch (error) {
    console.error('Webhook handler error:', error);
    res.status(500).send('Internal Server Error');
  }
});

/**
 * Handle subscription created/updated
 */
async function handleSubscriptionUpdated(subscription: Stripe.Subscription): Promise<void> {
  const customerId = subscription.customer as string;

  // Get user by Stripe customer ID
  const userSnapshot = await db
    .ref('subscriptions')
    .orderByChild('stripeCustomerId')
    .equalTo(customerId)
    .once('value');

  if (!userSnapshot.exists()) {
    console.warn(`User not found for customer ${customerId}`);
    return;
  }

  const uid = Object.keys(userSnapshot.val())[0];

  // Map Stripe status to app status
  const statusMap: Record<string, 'active' | 'past_due' | 'canceled'> = {
    active: 'active',
    past_due: 'past_due',
    canceled: 'canceled',
  };

  const tier = subscription.items.data[0]?.price?.id === process.env.NEXT_PUBLIC_STRIPE_PRICE_ID
    ? 'premium'
    : 'free';

  await db.ref(`subscriptions/${uid}`).update({
    tier,
    status: statusMap[subscription.status] || 'active',
    stripeSubscriptionId: subscription.id,
    currentPeriodStart: subscription.current_period_start * 1000,
    currentPeriodEnd: subscription.current_period_end * 1000,
    updatedAt: Date.now(),
  });

  console.log(`Subscription updated for user ${uid}: ${subscription.status}`);
}

/**
 * Handle subscription canceled
 */
async function handleSubscriptionDeleted(subscription: Stripe.Subscription): Promise<void> {
  const customerId = subscription.customer as string;

  const userSnapshot = await db
    .ref('subscriptions')
    .orderByChild('stripeCustomerId')
    .equalTo(customerId)
    .once('value');

  if (!userSnapshot.exists()) {
    console.warn(`User not found for customer ${customerId}`);
    return;
  }

  const uid = Object.keys(userSnapshot.val())[0];

  await db.ref(`subscriptions/${uid}`).update({
    tier: 'free',
    status: 'canceled',
    canceledAt: Date.now(),
    updatedAt: Date.now(),
  });

  console.log(`Subscription canceled for user ${uid}`);
}

/**
 * Handle payment succeeded
 */
async function handlePaymentSucceeded(invoice: Stripe.Invoice): Promise<void> {
  // Invoice is paid, subscription is confirmed
  // (already handled by subscription events above)
  console.log(`Payment succeeded for invoice ${invoice.id}`);
}

/**
 * Handle payment failed
 */
async function handlePaymentFailed(invoice: Stripe.Invoice): Promise<void> {
  const customerId = invoice.customer as string;

  const userSnapshot = await db
    .ref('subscriptions')
    .orderByChild('stripeCustomerId')
    .equalTo(customerId)
    .once('value');

  if (!userSnapshot.exists()) return;

  const uid = Object.keys(userSnapshot.val())[0];

  // Set status to past_due
  await db.ref(`subscriptions/${uid}`).update({
    status: 'past_due',
    updatedAt: Date.now(),
  });

  console.log(`Payment failed for user ${uid}, status set to past_due`);
}
```

### 2.2 Deployment

```bash
# Deploy Cloud Function
cd backend/functions
npm install
firebase deploy --only functions:stripeWebhook

# Verify deployment
firebase functions:list
```

### 2.3 Test Locally

```bash
# In one terminal, start Next.js dev server
cd nutritrack-web
npm run dev

# In another terminal, start Stripe CLI listener
stripe listen --forward-to localhost:3000/api/webhooks/stripe

# Copy the signing secret output by stripe listen
# Add to .env.local: STRIPE_WEBHOOK_SECRET=whsec_...

# In a third terminal, trigger test events
stripe trigger customer.subscription.created
stripe trigger invoice.payment_succeeded
```

---

## Part 3: Environment Variables

**File**: `.env.local`

```bash
# Stripe (public - safe to expose)
NEXT_PUBLIC_STRIPE_PRICE_ID=price_1Qs...xxx

# Stripe (secret - never commit this file)
STRIPE_SECRET_KEY=sk_test_...xxx
STRIPE_WEBHOOK_SECRET=whsec_...xxx  # From stripe listen or webhook settings
```

**File**: `.env.example` (commit this)

```bash
# Stripe
NEXT_PUBLIC_STRIPE_PRICE_ID=price_xxx
STRIPE_SECRET_KEY=sk_test_xxx
STRIPE_WEBHOOK_SECRET=whsec_xxx
```

---

## Part 4: Customer Lifecycle

### Signup Flow

```
1. User signs up with email/password (Firebase Auth)
2. Trigger: onUserCreate() Cloud Function
3. Create /users/$uid
4. Create /subscriptions/$uid: tier=free, status=active
5. User can log up to 10 meals/day
```

### Upgrade to Premium Flow

```
1. User clicks "Upgrade" button
2. Client calls POST /api/stripe/checkout-session
   {
     uid: "user123",
     priceId: "price_1Qs...xxx",  // From NEXT_PUBLIC_STRIPE_PRICE_ID
     successUrl: "https://app/dashboard",
     cancelUrl: "https://app/upgrade"
   }
3. Backend creates Stripe checkout session
   - priceId: premium monthly subscription
   - customerEmail: user@example.com
   - metadata: { uid: "user123" }
4. Backend returns sessionId
5. Client redirects to Stripe Checkout (stripe.redirectToCheckout(sessionId))
6. User enters card details, completes payment
7. Stripe creates Customer and Subscription
8. Webhook fires: customer.subscription.created
9. Cloud Function updates /subscriptions/$uid
   - tier: premium
   - status: active
   - stripeCustomerId: cus_...
   - stripeSubscriptionId: sub_...
10. User sees "Premium" badge, unlimited meals unlocked
```

### Renew Subscription (Automatic)

```
1. Monthly renewal date arrives
2. Stripe charges card automatically
3. If payment succeeds:
   - Webhook: invoice.payment_succeeded
   - Subscription remains active
4. If payment fails:
   - Webhook: invoice.payment_failed
   - Cloud Function sets status: past_due
   - User sees warning, can retry payment
```

### Cancel Subscription Flow

```
1. User clicks "Cancel Premium" in settings
2. Client calls POST /api/stripe/cancel-subscription
   { uid: "user123" }
3. Backend:
   - Retrieves stripeSubscriptionId from /subscriptions/$uid
   - Calls stripe.subscriptions.del(stripeSubscriptionId)
4. Stripe cancels subscription
5. Webhook fires: customer.subscription.deleted
6. Cloud Function updates /subscriptions/$uid
   - tier: free
   - status: canceled
   - canceledAt: Date.now()
7. User downgraded to free tier
   - Meal limit: 10/day
```

---

## Part 5: Testing Checklist

Before going live, verify each flow:

### 5.1 Local Testing (Stripe Test Mode)

#### Test Cards
```
Success: 4242 4242 4242 4242
Decline: 4000 0000 0000 0002
Expired: 4000 0000 0000 0069
```

#### Checklist
- [ ] Signup creates free tier subscription
- [ ] Upgrade to premium redirects to Stripe Checkout
- [ ] Stripe Checkout loads correctly
- [ ] Payment succeeds → webhook updates RTDB → tier becomes premium
- [ ] Premium user can log unlimited meals
- [ ] Cancel subscription → tier downgraded to free
- [ ] Payment declined → status set to past_due
- [ ] Webhook signature verified (reject invalid signatures)
- [ ] Webhook idempotent (replay same event twice → no duplicate updates)

#### Commands
```bash
# Test webhook listener
stripe listen --forward-to localhost:3000/api/webhooks/stripe

# Trigger test events
stripe trigger customer.subscription.created
stripe trigger customer.subscription.updated
stripe trigger customer.subscription.deleted
stripe trigger invoice.payment_succeeded
stripe trigger invoice.payment_failed

# View webhook logs
stripe logs tail --filter status:succeeded
```

### 5.2 Firebase Security Rules Testing

```bash
# Deploy security rules with test mode
firebase deploy --only database

# In Firebase Console, Security Rules tab:
# - Test: User can read/write own subscriptions
# - Test: User cannot read other user's data
# - Test: Invalid subscription status rejected
```

### 5.3 Staging Testing (With Webhooks)

1. Deploy to staging environment
2. Setup Stripe webhook pointing to staging URL
3. Run full customer flow with real Stripe test keys
4. Monitor Firebase RTDB for updates
5. Check email receipts from Stripe

### 5.4 Production Checklist

Before switching to live keys:

- [ ] Use `sk_live_...` secret key (not test key)
- [ ] Use live `price_...` ID from product
- [ ] Webhook URL points to production domain
- [ ] HTTPS enforced on all endpoints
- [ ] Webhook signing secret set to live secret
- [ ] Test payment with real card (use test card 4242 4242 4242 4242 first)
- [ ] Monitor Stripe dashboard for failed webhooks
- [ ] Monitor Firebase logs for errors
- [ ] Customer support plan for subscription issues

---

## Part 6: API Endpoints

### POST /api/stripe/checkout-session

**Create Stripe Checkout session**

```bash
curl -X POST https://app.example.com/api/stripe/checkout-session \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $USER_ID_TOKEN" \
  -d '{
    "priceId": "price_1Qs...xxx",
    "successUrl": "https://app.example.com/dashboard",
    "cancelUrl": "https://app.example.com/upgrade"
  }'
```

**Response**:
```json
{
  "sessionId": "cs_test_abc123",
  "url": "https://checkout.stripe.com/pay/cs_test_abc123"
}
```

### POST /api/stripe/cancel-subscription

**Cancel user's subscription**

```bash
curl -X POST https://app.example.com/api/stripe/cancel-subscription \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $USER_ID_TOKEN" \
  -d '{}'
```

**Response**:
```json
{
  "status": "canceled",
  "tier": "free"
}
```

### GET /api/stripe/customer

**Get current subscription status**

```bash
curl -X GET https://app.example.com/api/stripe/customer \
  -H "Authorization: Bearer $USER_ID_TOKEN"
```

**Response**:
```json
{
  "tier": "premium",
  "status": "active",
  "currentPeriodEnd": 1729417600000,
  "stripeCustomerId": "cus_..."
}
```

---

## Part 7: Data Flow Diagram

```
User Signup
├─ Firebase Auth creates user
├─ Cloud Function: onUserCreate()
├─ Create /users/$uid
└─ Create /subscriptions/$uid (free tier)

User Upgrade
├─ Click "Upgrade to Premium"
├─ POST /api/stripe/checkout-session
├─ Create Stripe Checkout Session
├─ Redirect to checkout.stripe.com
├─ User enters card → Stripe processes payment
└─ Stripe creates Customer + Subscription

Stripe Webhook
├─ customer.subscription.created
├─ Cloud Function: handleSubscriptionUpdated()
├─ Update /subscriptions/$uid: tier=premium, status=active
├─ Update stripeCustomerId, stripeSubscriptionId
└─ User sees premium features unlocked

Monthly Renewal
├─ Stripe charges card automatically
├─ If success: invoice.payment_succeeded
│  └─ Subscription remains active
├─ If fail: invoice.payment_failed
│  └─ Set /subscriptions/$uid/status: past_due
└─ User prompted to retry payment

User Cancel
├─ Click "Cancel Premium"
├─ POST /api/stripe/cancel-subscription
├─ Call stripe.subscriptions.del()
└─ Stripe webhook: customer.subscription.deleted

Cloud Function Cancel
├─ Receives customer.subscription.deleted event
├─ Update /subscriptions/$uid
│  ├─ tier: free
│  ├─ status: canceled
│  └─ canceledAt: now()
└─ User downgraded to free tier (10 meals/day)
```

---

## Part 8: Error Handling

### Webhook Failures

**Issue**: Webhook delivery failed (network error, timeout)

**Solution**:
- Stripe retries for 3 days automatically
- Monitor [Stripe Dashboard → Developers → Webhooks → Events](https://dashboard.stripe.com/webhooks) for failed events
- Manually trigger webhook in Stripe dashboard to replay

### Customer Not Found

**Issue**: Webhook fires but user not in Firebase

**Cause**: Race condition (webhook fires before user signup completes)

**Solution**:
- Cloud Function checks if user exists before updating
- If not found, store event in a queue for retry
- Retry queue job processes once user is created

### Duplicate Subscriptions

**Issue**: Same subscription created twice

**Cause**: Webhook idempotency not enforced

**Solution**:
- Store `stripeSubscriptionId` in RTDB
- On webhook, check if subscription already exists
- Skip if already processed

### Security: Webhook Signature Verification

**Always verify webhook signatures to prevent spoofing**:

```typescript
import Stripe from 'stripe';

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!);

try {
  const event = stripe.webhooks.constructEvent(
    req.rawBody,      // Raw request body (not parsed JSON)
    sig,              // Stripe-Signature header
    process.env.STRIPE_WEBHOOK_SECRET!,
  );
  // Process event
} catch (err) {
  // Reject request - invalid signature
  res.status(400).send('Invalid signature');
}
```

---

## Summary

| Step | Tool | Owner |
|------|------|-------|
| Setup Product & Pricing | Stripe Dashboard | You |
| Create Webhook | Stripe Dashboard | You |
| Implement Webhook Handler | Cloud Functions | Backend |
| Setup Checkout API | Next.js API Routes | Frontend |
| Deploy Functions | Firebase CLI | DevOps |
| Test Locally | Stripe CLI | QA |
| Test Staging | Stripe Dashboard | QA |
| Go Live | Switch to live keys | DevOps |

---

Next Step: See `migration-guide.md` for complete setup walkthrough.
