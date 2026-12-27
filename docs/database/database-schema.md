# Firebase Realtime Database Schema - NutriTrack MVP

## Architecture Overview

NutriTrack uses **Firebase Realtime Database (RTDB)**, a JSON tree structure designed for real-time client-server sync. Unlike Firestore collections, RTDB is a single tree optimized for specific query patterns.

**Design Philosophy**: Query patterns drive structure. The schema is organized by user ID first, then by data type, enabling efficient date-range queries and quota checks.

---

## JSON Tree Structure

```
{
  "users": {
    "$uid": {
      "email": "user@example.com",
      "displayName": "John Doe",
      "photoURL": "https://...",
      "createdAt": 1626739200000,
      "updatedAt": 1626739200000
    }
  },
  
  "subscriptions": {
    "$uid": {
      "tier": "premium",                    // "free" or "premium"
      "status": "active",                   // "active", "past_due", "canceled"
      "stripeCustomerId": "cus_...",
      "stripeSubscriptionId": "sub_...",
      "currentPeriodStart": 1626739200000,
      "currentPeriodEnd": 1629417600000,
      "canceledAt": null,
      "updatedAt": 1626739200000
    }
  },
  
  "meals": {
    "$uid": {
      "$date": {                            // ISO date string: "2026-07-20"
        "$mealId": {
          "id": "meal_abc123",
          "name": "Grilled Chicken Salad",
          "date": "2026-07-20",
          "timestamp": 1626739200000,
          "calories": 450,
          "macros": {
            "protein": 35,    // grams
            "carbs": 25,      // grams
            "fat": 18         // grams
          },
          "notes": "Lunch at work",
          "source": "manual",              // "manual" or "vision"
          "createdAt": 1626739200000,
          "updatedAt": 1626739200000
        }
      }
    }
  },
  
  "analytics": {
    "$uid": {
      "$date": {                            // ISO date string: "2026-07-20"
        "date": "2026-07-20",
        "totalCalories": 1850,
        "mealCount": 3,
        "macros": {
          "protein": 120,
          "carbs": 200,
          "fat": 65
        },
        "updatedAt": 1626739200000
      }
    }
  },
  
  "quotas": {
    "$uid": {
      "$date": {                            // ISO date string: "2026-07-20"
        "mealCount": 3,
        "isLimitExceeded": false,
        "updatedAt": 1626739200000
      }
    }
  }
}
```

---

## Data Types Reference

| Field | Type | Description | Constraints |
|-------|------|-------------|-------------|
| `$uid` | string | Firebase Auth UID | Unique per user |
| `$date` | string | ISO 8601 date | Format: YYYY-MM-DD |
| `$mealId` | string | Unique meal identifier | Auto-generated UUID or timestamp |
| `email` | string | User email | Must be unique |
| `displayName` | string | User's full name | Optional, max 255 chars |
| `photoURL` | string | Avatar URL | Optional, must be valid URL |
| `createdAt` / `updatedAt` | number | Unix timestamp (ms) | Server-generated, immutable |
| `calories` | number | Total calories | Must be > 0, integer |
| `protein` / `carbs` / `fat` | number | Grams of macronutrient | Must be >= 0, decimals OK (1 decimal place) |
| `timestamp` | number | When meal was eaten (ms) | Server-generated |
| `notes` | string | User-added notes | Optional, max 500 chars |
| `source` | string | "manual" or "vision" | Tracks how data was captured |
| `tier` | string | "free" or "premium" | Determines feature access |
| `status` | string | "active", "past_due", "canceled" | Subscription state |
| `stripeCustomerId` | string | Stripe customer ID | Starts with `cus_` |
| `stripeSubscriptionId` | string | Stripe subscription ID | Starts with `sub_` |

---

## Query Patterns & Indexes

### Pattern 1: Get All Meals for User in Date Range

**Query**: Fetch meals between 2026-07-01 and 2026-07-31

```
/meals/$uid/2026-07-01  (startAt)
/meals/$uid/2026-07-31  (endAt)
```

**Why This Works**: Dates are ISO strings, naturally sortable lexicographically. Date becomes a key in the tree.

**Firebase Index Required**:
```json
{
  ".read": "auth != null",
  ".write": "auth != null",
  "meals": {
    "$uid": {
      ".indexOn": ["date"]
    }
  }
}
```

**Performance**: O(log n) lookup, then iterate results.

---

### Pattern 2: Get Daily Summary (Analytics)

**Query**: Fetch pre-aggregated daily totals for dashboard

```
/analytics/$uid/2026-07-20
```

**Why This Works**: Analytics are denormalized (duplicated from meals) for fast read access. Dashboard doesn't recalculate—it reads pre-computed totals.

**Trade-off**: Write cost increases (update analytics on every meal), read cost decreases (instant dashboard load).

**No index needed** (direct key lookup).

---

### Pattern 3: Check Meal Quota

**Query**: Count meals for today, compare to limit (free: 10/day, premium: unlimited)

```javascript
// Pseudo-code
const mealsToday = ref(`/meals/${uid}/2026-07-20`).val(); 
const count = Object.keys(mealsToday || {}).length;
const limit = subscription.tier === 'free' ? 10 : Infinity;
return count < limit;
```

**Why This Works**: Meals are keyed by date, so counting children under one date node is instant.

**No index needed** (direct key lookup).

---

### Pattern 4: Get User Subscription Status

**Query**: Check if subscription is active before allowing premium features

```
/subscriptions/$uid
```

**Why This Works**: Subscription is a single document under the user ID.

**No index needed** (direct key lookup).

---

### Pattern 5: List Recent Meals (Dashboard Feed)

**Query**: Get last 7 days of meals, most recent first

```javascript
// Client-side: orderByChild on timestamp within a date range
/meals/$uid/2026-07-14..2026-07-20  (date range)
```

**Firebase Index Required**:
```json
{
  "meals": {
    "$uid": {
      ".indexOn": ["timestamp"]
    }
  }
}
```

**Performance**: O(log n) for date-range, then O(k) for up to 7 days of meals.

---

## Firebase Security Rules

Security rules enforce access control and define indexes.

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

## Denormalization Strategy

### Meals → Analytics (Fan-Out Denormalization)

When a meal is added/updated/deleted, the analytics node for that day is recalculated:

**Write Flow**:
1. User adds meal → `/meals/$uid/2026-07-20/meal_abc123`
2. Cloud Function triggered
3. Recalculate daily totals from all meals that day
4. Update `/analytics/$uid/2026-07-20` with new totals

**Benefit**: Dashboard reads `/analytics/$uid/2026-07-20` once, no aggregation needed.

**Cost**: Every meal write triggers a write to analytics (2 writes per meal).

**Acceptable for MVP**: Meal volume (10-30 per day) is low, so write cost is minimal.

---

## Quota Tracking

### Implementation

```javascript
// Check quota before allowing new meal
async function checkAndIncrementQuota(uid: string, date: string): Promise<boolean> {
  const snapshot = await admin
    .database()
    .ref(`/meals/${uid}/${date}`)
    .once('value');
  
  const mealCount = Object.keys(snapshot.val() || {}).length;
  const subscription = await getSubscriptionStatus(uid);
  
  if (subscription.tier === 'free' && mealCount >= 10) {
    throw new Error('Daily meal limit (10) reached for free tier');
  }
  
  return true;
}
```

---

## Data Lifecycle

### User Signup
```
1. Firebase Auth creates user → auto-generates $uid
2. POST /api/createUser → create /users/$uid
3. Cloud Function creates /subscriptions/$uid with tier=free
```

### Add Meal
```
1. Client POST /api/meals
2. Validate auth + quota
3. Create /meals/$uid/$date/$mealId
4. Cloud Function updates /analytics/$uid/$date (sum all meals that day)
5. Cloud Function updates /quotas/$uid/$date (count meals)
```

### Upgrade to Premium
```
1. Client initiates Stripe checkout
2. Stripe webhook → Cloud Function
3. Update /subscriptions/$uid: tier=premium, stripeSubscriptionId=sub_...
4. Client sees unlimited meals
```

### Cancel Subscription
```
1. Stripe webhook (customer.subscription.deleted)
2. Cloud Function sets /subscriptions/$uid/status=canceled
3. Client downgrades to free tier (enforces 10-meal limit)
```

---

## Constraints & Validation

| Entity | Constraint | Enforced At |
|--------|-----------|------------|
| Email | Unique | Cloud Function on signup |
| Meal Calories | > 0 | Security rule + client-side |
| Macros (P/C/F) | >= 0 | Security rule + client-side |
| Subscription Status | enum (active, past_due, canceled) | Security rule |
| Date Format | ISO 8601 (YYYY-MM-DD) | Security rule + client-side |
| Meal Limit (Free) | Max 10/day | Cloud Function on add |
| Meal Limit (Premium) | Unlimited | Checked in quota logic |

---

## Indexing Summary

| Path | Index | Reason |
|------|-------|--------|
| `/subscriptions/$uid` | `.indexOn: ["status"]` | Filter active subscriptions |
| `/meals/$uid` | `.indexOn: ["date", "timestamp"]` | Date-range queries, recent meals |

---

## Data Volume Estimation

For a single user adding ~25 meals/day:

| Node | Daily Growth | Monthly | Yearly |
|------|--------------|---------|--------|
| `/meals/$uid` | 25 records | ~750 | ~9,000 |
| `/analytics/$uid` | 1 record | ~30 | ~365 |
| `/quotas/$uid` | 1 record | ~30 | ~365 |

**Total per user**: ~9,750 meal records + 395 analytics/quota records per year.

At 1MB per 100 entries: ~98KB per user/year. Negligible database size.

---

## Migration from Firestore (if needed)

If you previously used Firestore collections, the schema differs:

| Firestore | RTDB |
|-----------|------|
| `/users/{uid}` collection | `/users/$uid` path |
| `/meals` collection | `/meals/$uid/$date/$mealId` tree |
| Compound indexes | `.indexOn` in security rules |
| Server timestamps | Explicit `createdAt` / `updatedAt` fields |

Migration script provided in `migration-guide.md`.

---

## Summary

- **Tree is organized by user ID** → Natural sharding, fast user isolation
- **Meals keyed by date** → Efficient date-range queries
- **Analytics denormalized** → Instant dashboard loads
- **Quotas tracked by date** → Fast limit checks
- **Indexes minimal** (2 total) → Cheaper, faster writes
- **Security rules enforce types** → Data integrity at trust boundary
