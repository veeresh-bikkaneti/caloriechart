# GLOSSARY.md – NutriTrack Business Logic & Slang

## Core Entities

### User
- **System name**: `User` (Firebase Auth principal)
- **Stored on**: Firebase Auth + Firestore user document
- **Contains**: Email, preferences (macros, allergies, budget, timeline), subscription tier

### Food Log
- **System name**: `FoodLog`
- **Business term**: "Meal entry" or "logged meal"
- **Stored on**: Firebase Realtime DB + PostgreSQL backup
- **Tracks**: Date, time, foods consumed, estimated macros, cost, guardrail results

### Meal (LLM-Generated)
- **System name**: `Meal` (agent output)
- **Business term**: "Recommended meal" or "suggested plan"
- **Lifecycle**: Agent generates → guardrails evaluate → frontend displays → user accepts/rejects
- **Output schema**: `{ name, foods[], macros, cost, prep_time, guardrail_status }`

### Goal
- **System name**: `Goal`
- **Business term**: "Macro target" or "daily target"
- **Values**: `{ user_id, calorie_limit, protein_g, fat_g, carb_g, budget_cents, allergies[], dietary_restrictions[] }`

### Memory (Episodic)
- **System name**: `Memory` (episodic logging)
- **Business term**: "Decision log" or "meal journal"
- **Stored on**: PostgreSQL (audit trail)
- **Contains**: User ID, meal ID, guardrail checks run, results, timestamp

---

## Guardrail Checks (5 Deterministic Functions)

### 1. Allergy Compliance Check
- **Function name**: `checkAllergyCompliance(meal, user_allergies)`
- **Business term**: "Allergy block" or "safety filter"
- **Logic**:
  ```
  FOR each ingredient in meal:
    IF ingredient matches any user_allergy:
      RETURN { status: 'BLOCKED', reason: 'Allergy risk', offending_ingredient }
  RETURN { status: 'PASSED' }
  ```
- **Result type**: Hard block (meal rejected)
- **Audit**: All checks logged, no exceptions

### 2. Macro Boundary Check
- **Function name**: `checkMacroBoundary(meal, user_goals)`
- **Business term**: "Macro adjust" or "target check"
- **Logic**:
  ```
  meal_total = meal.protein + meal.fat + meal.carbs
  daily_total = user_current_intake + meal_total
  
  IF daily_total > user_goals.calories * 1.2:  // 20% overage
    RETURN { status: 'SOFT_ADJUST', reason: 'Exceeds target', suggestion: lower_calorie_swap }
  RETURN { status: 'PASSED' }
  ```
- **Result type**: Soft adjust (alternative suggested)
- **Audit**: Logged with original meal + suggested swap

### 3. Budget Ceiling Check
- **Function name**: `checkBudgetCeiling(meal, user_budget, daily_spent)`
- **Business term**: "Budget block" or "cost filter"
- **Logic**:
  ```
  daily_total_cost = daily_spent + meal.cost_cents
  
  IF daily_total_cost > user_budget.daily_cents:
    RETURN { status: 'BLOCKED', reason: 'Over budget', available_budget }
  RETURN { status: 'PASSED' }
  ```
- **Result type**: Hard block (meal rejected)
- **Audit**: Cost breakdown logged, budget remaining tracked

### 4. Timeline Feasibility Check
- **Function name**: `checkTimelineFeasibility(meal, user_schedule)`
- **Business term**: "Time check" or "prep feasibility"
- **Logic**:
  ```
  available_minutes = minutes_until_next_event(user)
  meal_prep_minutes = meal.prep_time_estimated
  
  IF meal_prep_minutes > available_minutes * 0.8:  // Need 80% of time for buffer
    RETURN { status: 'WARN', reason: 'Tight timeline', faster_recipes: [...] }
  RETURN { status: 'PASSED' }
  ```
- **Result type**: Warning (faster options suggested)
- **Audit**: Logged with available time + suggested faster meals

### 5. Nutrition Completeness Check
- **Function name**: `checkNutritionCompleteness(meal, user_daily_intake)`
- **Business term**: "Nutrient check" or "completeness warning"
- **Logic**:
  ```
  daily_nutrients = user_daily_intake + meal.nutrients
  
  missing_nutrients = []
  FOR each key_nutrient in [vitaminA, vitaminB12, iron, calcium, fiber]:
    IF daily_nutrients[key_nutrient] < min_daily_value:
      missing_nutrients.append(key_nutrient)
  
  IF missing_nutrients.length > 0:
    RETURN { status: 'WARN', reason: 'Missing nutrients', suggestions: [...] }
  RETURN { status: 'PASSED' }
  ```
- **Result type**: Warning (supplement suggestions)
- **Audit**: Logged with deficit nutrients + suggestions

---

## Agent Components

### Meal-Planner Agent
- **Full name**: `MealPlannerAgent`
- **Role**: Generate N meal recommendations based on user goals + preferences
- **Input**: User goals (macros, allergies, budget, timeline), dietary restrictions
- **Process**:
  1. Query Spoonacular (via proxy) for recipes matching criteria
  2. For each recipe: run 5 guardrail checks
  3. Return only passing meals, sorted by user preference
- **Output**: `{ meals: [{ name, foods[], macros, cost, guardrail_status }], timestamp }`
- **Memory**: Logs each recommendation + outcome (accepted/rejected/why)

### Guardrail Engine
- **Full name**: `GuardrailEngine`
- **Role**: Evaluate meal safety before presenting to user
- **Inputs**: Meal object, User goals
- **Outputs**: `{ passed: boolean, checks_run: [check_name, status, reason], violations: [detail] }`
- **Deterministic**: No ML, no probabilistic scoring (all hard rules)
- **Audit**: Every meal + every check logged for compliance

---

## API Endpoints (Meal Planning Flow)

### Generate Meal Plan
```
POST /api/meals/generate
Request: { user_id, days: 7, preferences: { quick: true, budget_cents: 5000 } }
Response: { meals: [Meal], generated_at, guardrail_summary }
```

### Log Meal Acceptance
```
POST /api/meals/log
Request: { user_id, meal_id, accepted: true }
Response: { logged: true, memory_id, daily_progress }
```

### Get Guardrail Report
```
GET /api/meals/{meal_id}/guardrails
Response: { meal, checks: [{ name, status, reason, suggestion? }], passed: boolean }
```

---

## Memory Layers (4 Types)

### Episodic Memory
- **Stores**: Every meal recommendation, every guardrail check, acceptance/rejection
- **Format**: Time-series log in PostgreSQL
- **Use**: Audit trail, compliance proof, behavioral trends
- **Example**: "On 7/25 at 18:30, agent recommended pasta carbonara. Allergy check: PASSED. Macro check: SOFT_ADJUST (suggested lighter version). User accepted adjusted recipe."

### Procedural Memory
- **Stores**: Learned patterns about user behavior
- **Format**: Aggregated statistics (e.g., "user accepts quick meals >80% of time")
- **Use**: Agent ranking, preference learning
- **Example**: "User prefers meals <15min prep time Mon-Fri, >30min on weekends"

### Semantic Memory
- **Stores**: User profile facts (static)
- **Format**: Structured data (allergies, cuisines, dietary restrictions)
- **Use**: Guardrail checks, meal filtering
- **Example**: `{ allergies: ['peanuts', 'shellfish'], cuisines: ['Italian', 'Asian'], restrictions: ['vegetarian'] }`

### User Preferences
- **Stores**: Explicit settings (macro targets, budget, timeline)
- **Format**: JSON object, user-editable
- **Use**: Goal constraints, guardrail thresholds
- **Example**: `{ daily_calories: 2000, daily_budget: 5000_cents, macro_split: { protein: 0.30, fat: 0.25, carbs: 0.45 } }`

---

## Status Codes (Guardrail Results)

| Code | Meaning | Action | Logged |
|------|---------|--------|--------|
| `PASSED` | All checks passed | Display meal | ✅ Yes |
| `BLOCKED` | Hard rule failed (allergy, budget) | Reject meal, show reason | ✅ Yes |
| `SOFT_ADJUST` | Suggestion made (macro overage) | Display suggestion | ✅ Yes |
| `WARN` | Warning issued (missing nutrients) | Display warning + tips | ✅ Yes |

---

## Terminology Map (English → Code)

| Business Term | Code Name | File |
|---------------|-----------|------|
| "Meal entry" | `FoodLog` | `backend/src/entities/FoodLog.ts` |
| "Recommended meal" | `Meal` | `backend/src/types/meal.ts` |
| "Allergy block" | `checkAllergyCompliance()` | `backend/src/guards/allergyCheck.ts` |
| "Macro adjust" | `checkMacroBoundary()` | `backend/src/guards/macroCheck.ts` |
| "Budget block" | `checkBudgetCeiling()` | `backend/src/guards/budgetCheck.ts` |
| "Time check" | `checkTimelineFeasibility()` | `backend/src/guards/timelineCheck.ts` |
| "Nutrient check" | `checkNutritionCompleteness()` | `backend/src/guards/nutritionCheck.ts` |
| "Decision log" | `Memory` (episodic) | `backend/src/entities/Memory.ts` |
| "Meal-planner agent" | `MealPlannerAgent` | `backend/src/agents/mealPlanner.ts` |
| "Guardrail engine" | `GuardrailEngine` | `backend/src/guards/engine.ts` |

---

## Acronyms & Shorthand

| Acronym | Full Form | Context |
|---------|-----------|---------|
| MVP | Minimal Viable Product | First release (web-only, no mobile) |
| BYOK | Bring Your Own Key | LLM Gateway v1 (archived) |
| USDA FDC | USDA Food Data Central | Nutrition API (free) |
| OFF | Open Food Facts | Barcode database (free) |
| 3-way sync | Fitness + Nutrition + Health | Future integration roadmap |
| Macro | Macronutrient (protein, fat, carbs) | Daily target tracking |
| Guardrail | Deterministic safety check | No ML, rule-based validation |
| Episodic | Meal recommendation history | Audit trail + learning signal |

---

## Common Queries (for Obsidian Graph)

**Q: What meals did user reject, and why?**  
A: Query `Memory` table where `status='rejected'`, group by `reason` (allergy_block, budget_block, macro_adjust, timeline_warn)

**Q: Is this recipe safe for this user?**  
A: Run guardrail checks in order: allergy → budget → macro → timeline → nutrition

**Q: What's the user's current daily macro intake?**  
A: Sum `FoodLog` entries for today, run against user's `Goal`

**Q: Which meal had the longest prep time?**  
A: Find max `Meal.prep_time` from accepted meals, recommend faster options for future

