# Phase 1 Manual API Tests

Prerequisites:
- Dev server running: `npm run dev` (from nutritrack-web/)
- Server at http://localhost:3000

## 1. GET /api/exercises

```bash
curl -X GET http://localhost:3000/api/exercises \
  -H "Content-Type: application/json"
```

Expected: JSON object with ~25 exercises, each with `id`, `name`, `mets`, `category`.
Example: `{ "running_5mph": { "id": "running_5mph", "name": "Running (5 mph)", "mets": 9.8, ... } }`

## 2. POST /api/weight

```bash
curl -X POST http://localhost:3000/api/weight \
  -H "Content-Type: application/json" \
  -H "x-user-id: test-user-123" \
  -d '{
    "date": "2026-07-21",
    "weightLbs": 185,
    "notes": "Morning weight"
  }'
```

Expected: 201 Created. Response includes `id`, `date`, `weightLbs`, `timestamp`, etc.

## 3. GET /api/weight (30-day range)

```bash
curl -X GET "http://localhost:3000/api/weight?startDate=2026-06-21&endDate=2026-07-21" \
  -H "x-user-id: test-user-123"
```

Expected: 200 OK. JSON object keyed by date, each with weight entries.

## 4. POST /api/goals

```bash
curl -X POST http://localhost:3000/api/goals \
  -H "Content-Type: application/json" \
  -H "x-user-id: test-user-123" \
  -d '{
    "currentWeightLbs": 200,
    "targetWeightLbs": 180,
    "targetDate": "2026-10-19",
    "macroTargets": {
      "proteinPercent": 30,
      "carbsPercent": 45,
      "fatPercent": 25
    }
  }'
```

Expected: 201 Created. Response includes:
- `dailyCalorieTarget` (should be ~1223 for -777 deficit)
- `dailyDeficitCalories` (~-777)
- `computedMacros` { protein: 91, carbs: 137, fat: 30 }

## 5. GET /api/goals

```bash
curl -X GET http://localhost:3000/api/goals \
  -H "x-user-id: test-user-123"
```

Expected: 200 OK. Returns the user's active goal with computed macros.

## 6. GET /api/food/search?query=chicken (USDA)

```bash
curl -X GET "http://localhost:3000/api/food/search?query=chicken+breast" \
  -H "Content-Type: application/json"
```

Expected: 200 OK. Response:
```json
{
  "results": [
    {
      "id": "usda_...",
      "name": "Chicken Breast, ...",
      "macros": { "protein": 31.3, "carbs": 0, "fat": 3.6 },
      "source": "usda",
      "fromCache": false
    }
  ],
  "fromCache": false
}
```

**Second call** (should be cached):
```bash
curl -X GET "http://localhost:3000/api/food/search?query=chicken+breast"
```

Expected: `"fromCache": true` on second call.

## 7. GET /api/food/barcode/[upc] (Open Food Facts)

```bash
curl -X GET "http://localhost:3000/api/food/barcode/012345678" \
  -H "Content-Type: application/json"
```

Expected: 200 OK (if UPC found) or 404 (if not in Open Food Facts database).
Response (if found):
```json
{
  "result": {
    "id": "off_012345678",
    "name": "Product Name",
    "macros": { "protein": ..., "carbs": ..., "fat": ... },
    "source": "barcode",
    "fromCache": false
  },
  "fromCache": false
}
```

Try a real UPC: `4306188` (Coca-Cola) or `5000112127701` (Gillette).

---

## Verification Checklist

- [ ] All routes respond with correct status codes
- [ ] Food search caching works (second call returns `fromCache: true`)
- [ ] USDA API returns food with macros populated
- [ ] Open Food Facts API returns barcode results (or 404 for invalid UPC)
- [ ] Goal deficit math correct (check `dailyDeficitCalories`)
- [ ] Weight entries persist (POST then GET both work)

**Auth Note:** Currently using `x-user-id` header for testing. Replace with Firebase Auth integration before production.
