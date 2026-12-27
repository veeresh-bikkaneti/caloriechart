# Firebase RTDB + Stripe Setup Migration Guide

This guide walks through setting up Firebase Realtime Database and Stripe integration from scratch.

**Time estimate**: 30-45 minutes

---

## Phase 1: Firebase Realtime Database Setup (10 minutes)

### Step 1.1: Enable Firebase RTDB

1. Go to [Firebase Console](https://console.firebase.google.com/)
2. Select your NutriTrack project
3. Navigate to **Realtime Database** (left sidebar)
4. Click **Create Database**
   - **Location**: Choose closest to your users (us-central1 for US)
   - **Security Rules**: Start in **Test Mode** (will tighten rules later)
   - Click **Enable**

### Step 1.2: Review Initial Structure

After enabling, you'll see an empty JSON editor with:

```json
{
  "null": {}
}
```

This is normal. Leave it empty for now—data will populate as users sign up.

### Step 1.3: Update Security Rules

In Firebase Console:

1. Click **Rules** tab (top)
2. Replace everything with the rules from `database-schema.md`
3. Click **Publish**

Your rules should look like:

```json
{
  "rules": {
    "users": {
      "$uid": {
        ".read": "$uid === auth.uid",
        ".write": "$uid === auth.uid",
        ".validate": "newData.hasChildren(['email', 'displayName'])"
      }
    },
    "subscriptions": {
      "$uid": {
        ".read": "$uid === auth.uid",
        ".write": "root.child('subscriptions').child($uid).exists() === false || root.child('subscriptions').child($uid).child('stripeCustomerId').val() !== null",
        ".indexOn": ["status"],
        "status": {
          ".validate": "newData.val() === 'active' || newData.val() === 'past_due' || newData.val() === 'canceled'"
        }
      }
    },
    "meals": {
      "$uid": {
        ".read": "$uid === auth.uid",
        ".write": "$uid === auth.uid",
        ".indexOn": ["date", "timestamp"],
        "$date": {
          ".validate": "newData.val().matches(/^\\d{4}-\\d{2}-\\d{2}$/)",
          "$mealId": {
            ".validate": "newData.hasChildren(['name', 'calories', 'date']) && newData.child('calories').val() > 0"
          }
        }
      }
    },
    "analytics": {
      "$uid": {
        ".read": "$uid === auth.uid",
        ".write": "$uid === auth.uid",
        "$date": {
          ".validate": "newData.hasChildren(['date', 'totalCalories'])"
        }
      }
    },
    "quotas": {
      "$uid": {
        ".read": "$uid === auth.uid",
        ".write": "$uid === auth.uid",
        "$date": {
          ".validate": "newData.child('mealCount').val() >= 0"
        }
      }
    }
  }
}
```

---

## Phase 2: Stripe Setup (15 minutes)

### Step 2.1: Create Stripe Account

1. Sign up at [stripe.com](https://stripe.com)
2. Verify email
3. Complete account setup
4. Switch to **Test Mode** (toggle in top-right)

### Step 2.2: Create Premium Product

1. Go to **Products** (left sidebar)
2. Click **+ New**
3. Fill in:
   - **Name**: "NutriTrack Premium"
   - **Type**: Service
   - **Description**: "Unlimited meal logging and advanced features"
4. Click **Save**

### Step 2.3: Create Monthly Price

1. Scroll down to **Pricing**
2. Click **+ Add Price**
3. Fill in:
   - **Billing Period**: Monthly (recurring)
   - **Price**: $14.99
   - **Currency**: USD
4. Click **Save**
5. Copy the **Price ID** (starts with `price_`)
6. Save to `.env.local`:
   ```bash
   NEXT_PUBLIC_STRIPE_PRICE_ID=price_1Qs...xxx
   ```

### Step 2.4: Get API Keys

1. Go to **Developers** (left sidebar)
2. Click **API Keys**
3. Under **Standard keys**, copy:
   - **Publishable key** → `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`
   - **Secret key** → `STRIPE_SECRET_KEY`
4. Save both to `.env.local`

### Step 2.5: Setup Webhook (Local Testing)

For local development, use Stripe CLI to forward webhooks:

```bash
# Install Stripe CLI (if not already installed)
# macOS:
brew install stripe/stripe-cli/stripe

# Windows (with Chocolatey):
choco install stripe

# Or download from: https://stripe.com/docs/stripe-cli#install

# Login to your Stripe account
stripe login

# Start webhook listener (in a terminal window)
stripe listen --forward-to localhost:3000/api/webhooks/stripe

# Output will show:
# Ready! Your webhook signing secret is: whsec_test_...
```

6. Copy the webhook signing secret from the output
7. Save to `.env.local`:
   ```bash
   STRIPE_WEBHOOK_SECRET=whsec_test_...
   ```

### Step 2.6: Setup Webhook (Production)

For production deployment:

1. In Stripe Dashboard, go to **Developers → Webhooks**
2. Click **+ Add Endpoint**
3. Fill in:
   - **Endpoint URL**: `https://your-domain.com/api/webhooks/stripe`
   - **Select Events**:
     - `customer.subscription.created`
     - `customer.subscription.updated`
     - `customer.subscription.deleted`
     - `invoice.payment_succeeded`
     - `invoice.payment_failed`
4. Click **Add Endpoint**
5. Click the endpoint to see **Signing Secret**
6. Copy signing secret
7. Save to production env vars (not in code):
   ```bash
   STRIPE_WEBHOOK_SECRET=whsec_live_...
   ```

---

## Phase 3: Environment Variables (5 minutes)

Create `.env.local` in `nutritrack-web/`:

```bash
# Firebase
NEXT_PUBLIC_FIREBASE_API_KEY=AIzaSy...
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=nutritrack.firebaseapp.com
NEXT_PUBLIC_FIREBASE_DATABASE_URL=https://nutritrack.firebaseio.com
NEXT_PUBLIC_FIREBASE_PROJECT_ID=nutritrack-app
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=nutritrack-app.appspot.com
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=123456789...
NEXT_PUBLIC_FIREBASE_APP_ID=1:123456789...

# Stripe
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_...
STRIPE_SECRET_KEY=sk_test_...
STRIPE_WEBHOOK_SECRET=whsec_test_...  # Or whsec_live_... for production
NEXT_PUBLIC_STRIPE_PRICE_ID=price_1Qs...

# Note: .env.local is in .gitignore (never commit secrets)
```

Also create `.env.example` (commit this, without values):

```bash
NEXT_PUBLIC_FIREBASE_API_KEY=xxx
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=xxx
NEXT_PUBLIC_FIREBASE_DATABASE_URL=xxx
NEXT_PUBLIC_FIREBASE_PROJECT_ID=xxx
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=xxx
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=xxx
NEXT_PUBLIC_FIREBASE_APP_ID=xxx

NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_xxx
STRIPE_SECRET_KEY=sk_test_xxx
STRIPE_WEBHOOK_SECRET=whsec_test_xxx
NEXT_PUBLIC_STRIPE_PRICE_ID=price_xxx
```

---

## Phase 4: Code Integration (5 minutes)

### Step 4.1: TypeScript Types

Already created at:
- `nutritrack-web/app/lib/types.ts` - Data models and type guards
- `nutritrack-web/app/lib/queries.ts` - Query helper functions

### Step 4.2: Firebase Client Setup

Check `nutritrack-web/app/lib/firebase.ts`:

```typescript
import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getDatabase } from 'firebase/database';

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  databaseURL: process.env.NEXT_PUBLIC_FIREBASE_DATABASE_URL,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getDatabase(app);
```

### Step 4.3: Create API Routes

Create endpoints in `nutritrack-web/app/api/`:

**`/api/auth/create-user.ts`** - Called after Firebase Auth signup
```typescript
import { db } from '@/lib/firebase';
import { ref, set } from 'firebase/database';

export async function POST(request: Request) {
  const { uid, email, displayName } = await request.json();

  // Create user profile
  await set(ref(db, `users/${uid}`), {
    email,
    displayName,
    createdAt: Date.now(),
    updatedAt: Date.now(),
  });

  // Create free tier subscription
  await set(ref(db, `subscriptions/${uid}`), {
    tier: 'free',
    status: 'active',
    stripeCustomerId: null,
    createdAt: Date.now(),
    updatedAt: Date.now(),
  });

  return Response.json({ success: true });
}
```

**`/api/stripe/checkout-session.ts`** - Create checkout session
```typescript
import Stripe from 'stripe';

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!);

export async function POST(request: Request) {
  const { uid, email } = await request.json();

  const session = await stripe.checkout.sessions.create({
    mode: 'subscription',
    payment_method_types: ['card'],
    line_items: [
      {
        price: process.env.NEXT_PUBLIC_STRIPE_PRICE_ID,
        quantity: 1,
      },
    ],
    customer_email: email,
    success_url: `${process.env.NEXT_PUBLIC_APP_URL}/dashboard?status=success`,
    cancel_url: `${process.env.NEXT_PUBLIC_APP_URL}/upgrade?status=canceled`,
    metadata: { uid },
  });

  return Response.json({ sessionId: session.id, url: session.url });
}
```

**`/api/webhooks/stripe.ts`** - Webhook handler (see stripe-setup.md)

---

## Phase 5: Cloud Functions (Optional but Recommended)

For production, setup Cloud Functions to:
- Auto-update analytics when meals change
- Handle webhook events reliably
- Enforce quota limits

See `stripe-setup.md` Part 2 for full Cloud Function code.

Deploy with:
```bash
cd backend/functions
npm install
firebase deploy --only functions
```

---

## Phase 6: Testing Checklist

### Manual Testing (Local)

1. **Signup:**
   ```bash
   npm run dev
   Go to http://localhost:3000/signup
   Create account with test email
   ```

2. **Check Firebase RTDB:**
   - Go to Firebase Console
   - Realtime Database tab
   - Should see `/users/[uid]` and `/subscriptions/[uid]`

3. **Upgrade to Premium:**
   ```bash
   Click "Upgrade to Premium"
   Use test card: 4242 4242 4242 4242
   Expiry: Any future date
   CVC: Any 3 digits
   ```

4. **Check Webhook:**
   - In Stripe CLI terminal, should see:
     ```
     POST /api/webhooks/stripe [200 OK]
     ```
   - In Firebase Console, `/subscriptions/[uid]` should update:
     ```json
     {
       "tier": "premium",
       "status": "active",
       "stripeCustomerId": "cus_...",
       "stripeSubscriptionId": "sub_...",
       "updatedAt": 1234567890
     }
     ```

5. **Test Quota Enforcement:**
   - Verify free user can log max 10 meals/day
   - Verify premium user can log unlimited meals

### Automated Testing

```bash
# Test webhook signature verification
npm test -- stripe.test.ts

# Test Firebase security rules
firebase emulators:start --import=backup_data
npm test -- security-rules.test.ts
```

---

## Phase 7: Deployment to Production

### Step 7.1: Switch to Live Keys

In your hosting platform (Vercel, Firebase Hosting, etc.):

1. Set environment variables:
   ```bash
   STRIPE_SECRET_KEY=sk_live_... (from Stripe Dashboard)
   STRIPE_WEBHOOK_SECRET=whsec_live_... (from Stripe Webhooks)
   NEXT_PUBLIC_STRIPE_PRICE_ID=price_... (live price ID)
   ```

2. Do NOT commit secrets to git

### Step 7.2: Deploy Cloud Functions

```bash
firebase deploy --only functions
```

### Step 7.3: Test Webhook

1. In Stripe Dashboard, go to **Webhooks**
2. Find your live endpoint
3. Click **Send test event**
4. Verify event appears in logs

### Step 7.4: Canary Test

1. Create test account
2. Upgrade to premium
3. Monitor Stripe Dashboard for webhook delivery
4. Monitor Firebase logs for errors
5. Verify RTDB updates within 5 seconds

---

## Phase 8: Monitoring & Alerts

### Stripe Dashboard

- **Customers**: Track signups and churn
- **Subscriptions**: Monitor active subscriptions
- **Webhooks**: Check for failed deliveries
- **Logs**: Review transaction history

### Firebase Console

- **Realtime Database**: Monitor storage and bandwidth
- **Rules Playground**: Test access patterns
- **Logs**: Search for errors

### Set Alerts

Stripe:
- [ ] Failed payment attempts > 5 in 1 hour
- [ ] Webhook delivery failures > 3

Firebase:
- [ ] Database exceeds 10GB (scaling warning)
- [ ] Security rules violations

---

## Troubleshooting

### Issue: Webhook not firing

**Solution**:
- Check Stripe webhook logs: Dashboard → Developers → Webhooks
- Verify endpoint URL is correct
- Check firewall allows incoming traffic
- Verify signing secret is correct

### Issue: User not found when webhook fires

**Solution**:
- Add retry logic in Cloud Function
- Store failed events in queue
- Replay queue after user signup completes

### Issue: Test card not working

**Solution**:
- Use official test cards:
  - `4242 4242 4242 4242` - Success
  - `4000 0000 0000 0002` - Decline
- Verify Stripe is in Test Mode (toggle top-right)

### Issue: .env.local not loading

**Solution**:
- Restart Next.js dev server
- Verify `.env.local` file exists in `nutritrack-web/` root
- Check file has correct key=value format

### Issue: Firebase auth error

**Solution**:
- Verify Firebase project credentials in `.env.local`
- Check Firebase Console → Authentication → Settings
- Ensure email/password provider is enabled

---

## Cleanup: Remove Test Data

Once everything is working, clean up test data:

```bash
# In Firebase Console:
# 1. Go to Realtime Database
# 2. Select test user data
# 3. Click delete (trash icon)

# Or use Firebase CLI:
firebase database:remove /users/test_user_id --confirm
```

---

## Summary

| Component | Setup Time | Owner |
|-----------|-----------|-------|
| Firebase RTDB | 5 min | DevOps |
| Stripe Products | 5 min | Product |
| Stripe Webhooks | 5 min | DevOps |
| Environment Vars | 2 min | DevOps |
| Code Integration | 10 min | Backend |
| Testing | 10 min | QA |
| Production Deploy | 10 min | DevOps |
| **Total** | **~45 min** | |

---

## Next Steps

1. Complete all phases above
2. Run testing checklist
3. Deploy to staging environment
4. Monitor for 24 hours
5. Deploy to production
6. Monitor Stripe dashboard for payment success rate

See `database-schema.md` for schema details and `stripe-setup.md` for webhook implementation.
