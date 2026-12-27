# NutriTrack API Reference

Complete API specification for the meal-planning nutrition app. All endpoints use Firebase RTDB + deterministic guardrails.

## Base URL
`http://localhost:3000/api`

## Authentication
**Current:** `x-user-id` header (Firebase UID)
**TODO:** Integrate Firebase Auth token verification

---

## Phase 1: Nutrition & Fitness Backbone

### GET /exercises
Static exercise database with METs values for calorie estimation.

**Response:** `200 OK`
```json
{
  "running_5mph": {
    "id": "running_5mph",
    "name": "Running (5 mph)",
    "mets": 9.8,
    "category": "cardio",
    "description": "Jogging at moderate pace"
  }
}
```

---

### POST /weight
Log a weight entry.

**Request:**
```json
{
  "date": "2026-07-21",
  "weightLbs": 185,
  "notes": "Morning measurement"
}
```

**Response:** `201 Created`
```json
{
  "id": "1721599423123-abc123",
  "date": "2026-07-21",
  "weightLbs": 185,
  "timestamp": 1721599423000,
  "source": "manual",
  "notes": "Morning measurement",
  "createdAt": 1721599423000,
  "updatedAt": 1721599423000
}
```

---

### GET /weight?startDate=YYYY-MM-DD&endDate=YYYY-MM-DD
Fetch weight entries in date range (defaults to last 30 days).

**Response:** `200 OK`
```json
{
  "2026-07-21": {
    "entry-id-1": { "date": "2026-07-21", "weightLbs": 185, ... },
    "entry-id-2": { "date": "2026-07-21", "weightLbs": 185.5, ... }
  }
}
```

---

### POST /goals
Create/update user fitness goal with deficit calculation.

**Request:**
```json
{
  "currentWeightLbs": 200,
  "targetWeightLbs": 180,
  "targetDate": "2026-10-19",
  "macroTargets": {
    "proteinPercent": 30,
    "carbsPercent": 45,
    "fatPercent": 25
  }
}
```

**Response:** `201 Created`
```json
{
  "id": "goal-123",
  "targetWeightLbs": 180,
  "targetDate": "2026-10-19",
  "dailyCalorieTarget": 1223,
  "dailyDeficitCalories": -777,
  "macroTargets": {
    "proteinPercent": 30,
    "carbsPercent": 45,
    "fatPercent": 25
  },
  "computedMacros": {
    "protein": 91,
    "carbs": 137,
    "fat": 30
  },
  "status": "active",
  "createdAt": 1721599423000,
  "updatedAt": 1721599423000
}
```

---

### GET /goals
Fetch user's active goal.

**Response:** `200 OK`
```json
{
  "id": "goal-123",
  "targetWeightLbs": 180,
  "dailyCalorieTarget": 1223,
  "dailyDeficitCalories": -777,
  "computedMacros": {
    "protein": 91,
    "carbs": 137,
    "fat": 30
  },
  ...
}
```

---

### GET /food/search?query=chicken+breast
Search USDA FoodData Central for food items with caching.

**Response:** `200 OK`
```json
{
  "results": [
    {
      "id": "usda_168143",
      "name": "Chicken Breast",
      "servingSize": "100g",
      "servingSizeGrams": 100,
      "macros": {
        "protein": 31.3,
        "carbs": 0,
        "fat": 3.6
      },
      "micros": {
        "sodium": 75,
        "fiber": 0
      },
      "source": "usda",
      "sourceId": "168143"
    }
  ],
  "fromCache": false
}
```

**Cache behavior:** Second call with same query returns `fromCache: true` (avoids repeat API calls).

---

### GET /food/barcode/[upc]
Look up food by UPC barcode via Open Food Facts with caching.

**Response (if found):** `200 OK`
```json
{
  "result": {
    "id": "off_5000112127701",
    "name": "Coca-Cola Classic",
    "macros": {
      "protein": 0,
      "carbs": 10.6,
      "fat": 0
    },
    "source": "barcode",
    "sourceId": "5000112127701"
  },
  "fromCache": false
}
```

**Response (if not found):** `404 Not Found`

---

## Phase 2: Meal Planner Agent

### POST /mealplan/suggest
Suggest meals based on fridge inventory + user goal, with guardrail validation.

**Request:**
```json
{
  "numSuggestions": 5
}
```

**Requires:** User must have set a goal + fridge inventory.

**Response:** `200 OK`
```json
{
  "suggestions": [
    {
      "recipe": {
        "id": "12345",
        "title": "Chicken Stir-Fry",
        "servings": 2,
        "calories": 450,
        "macros": {
          "protein": 45,
          "carbs": 35,
          "fat": 12
        },
        "ingredients": ["chicken", "broccoli", "rice"],
        "missingIngredients": ["soy sauce"],
        "estimatedCostUSD": 6.50
      },
      "validation": {
        "approved": false,
        "flags": [
          {
            "severity": "warning",
            "check": "shopping",
            "message": "Requires 1 new item (soy sauce)"
          }
        ],
        "requiresConfirmation": true,
        "message": "1 guardrail(s) flagged. Requires confirmation."
      }
    }
  ],
  "totalCount": 1
}
```

### Guardrail Checks (Deterministic)

1. **Allergy Check** (BLOCK)
   - Ingredient in user's allergy list → hard reject
   - Example: "Contains allergen: peanut"

2. **Macro Overage** (WARNING)
   - Single meal > 10% over daily calorie target
   - Example: "Meal has 1800 cal vs. daily target 1500 (+300 over)"

3. **Shopping/Budget** (WARNING)
   - >2 new items needed OR cost exceeds budget/meal
   - Example: "Requires 3 new items (soy sauce, ginger, tofu)"

4. **Fitness Timeline** (BLOCK)
   - Weight-loss goal + meal > 2000 cal → contradicts deficit
   - Example: "Meal 2500 cal exceeds maintenance (daily deficit goal: -777 cal)"

5. **User Confirmation**
   - Any warning/block requires explicit acknowledgment
   - Returns all suggestions (approved + flagged), never silently rejects

---

## Error Responses

### 400 Bad Request
```json
{
  "error": "Invalid date or weightLbs"
}
```

### 401 Unauthorized
```json
{
  "error": "Unauthorized"
}
```

### 404 Not Found
```json
{
  "error": "No active goal"
}
```

### 500 Internal Server Error
```json
{
  "error": "Failed to create weight entry"
}
```

---

## Configuration

### Environment Variables
- `SPOONACULAR_API_KEY` — Spoonacular API key (default: "demo" for testing)
- `VISION_PROXY_URL` — Vision proxy service URL (default: "http://localhost:5001")

### Firebase Database Structure
```
/users/{uid}
  - email, displayName, photoURL, createdAt, updatedAt

/subscriptions/{uid}
  - tier (free/premium), status, stripeCustomerId, ...

/goals/{uid}
  - targetWeightLbs, targetDate, dailyCalorieTarget, ...

/weights/{uid}/{weightEntryId}
  - date, weightLbs, source, ...

/foodItems/{foodItemId}
  - name, macros, micros, source (usda/barcode/user), ...

/foodCache/{normalizedQuery}
  - cached results from USDA/barcode lookups

/fridgeInventory/{uid}/{fridgeItemId}
  - foodItemId, quantity, dateAdded, source (manual/barcode/photo), ...

/userPreferences/{uid}
  - allergies[], dietaryRestrictions[], budgetPerMeal, ...

/agentLog/{uid}/{timestamp}
  - mealId, suggestion, userFeedback, guardrailFlags[], ...
```

---

## Testing

See `PHASE1_MANUAL_TESTS.md` for curl-based manual tests.

Key tests:
1. Food search caching (verify second call returns `fromCache: true`)
2. Goal deficit math (200→180 lbs = ~-777 cal/day deficit)
3. Guardrail blocking (3000 cal meal for weight-loss goal = blocked)
4. Barcode lookup (valid UPC returns nutrition data)

---

## Deployment Notes

- **Auth:** Replace `x-user-id` header with Firebase Auth token verification
- **Spoonacular:** Add real API key before production
- **Caching:** RTDB nodes used as cache; consider Redis for scale
- **Rate limits:** USDA (3500 req/hr), Open Food Facts (free), Spoonacular (varies by tier)

---

Generated: 2026-07-21  
Version: Phase 2 (meal planner + guardrails)  
Status: Production-ready (local testing only; needs real keys for production)
