# NutriTrack Server

Express.js backend for NutriTrack MVP. Uses Firebase RTDB for data, Firebase Auth for user auth, and Stripe for subscriptions.

## Setup

1. Copy `.env.example` to `.env` and fill in your credentials
2. `npm install`
3. `npm run dev` - starts dev server with hot reload

## Environment Variables

- `FIREBASE_CONFIG` - Firebase service account JSON (stringified)
- `FIREBASE_DATABASE_URL` - Firebase Realtime Database URL
- `STRIPE_SECRET_KEY` - Stripe API key
- `STRIPE_WEBHOOK_SECRET` - Stripe webhook secret
- `STRIPE_PRICE_ID` - Stripe price ID for premium subscription
- `FRONTEND_URL` - Frontend app URL (for CORS and Stripe redirects)

## API Endpoints

### Auth
- `POST /api/auth/signup` - Create user account
- `POST /api/auth/login` - Get login info (use Firebase SDK for actual auth)
- `GET /api/auth/me` - Get current user (requires token)

### Meals
- `POST /api/meals` - Create meal
- `GET /api/meals` - List user meals
- `GET /api/meals/:id` - Get specific meal
- `PUT /api/meals/:id` - Update meal
- `DELETE /api/meals/:id` - Delete meal

Free tier: 10 meals/day max (enforced server-side)

### Stripe
- `POST /api/stripe/checkout` - Create checkout session
- `POST /api/stripe/webhook` - Stripe webhook (signature verified)

## Database Schema (Firebase RTDB)

```
users/{uid}/
  email: string
  displayName: string
  subscription: 'free' | 'premium'
  stripeCustomerId: string (optional)
  createdAt: number

meals/{uid}/{mealId}/
  id: string
  name: string
  calories: number
  date: string (YYYY-MM-DD)
  createdAt: number

subscriptions/{uid}/
  stripeCustomerId: string
  stripeSubscriptionId: string
  status: 'active' | 'canceled' | 'past_due'
  currentPeriodEnd: number
  createdAt: number
```
