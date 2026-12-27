# Architecture

Root Vite/React app (`src/`). Client-only state — no server round-trip required to
render the daily loop; the backend (`backend/`) is used for auth and best-effort log
sync, not for computing the numbers shown on screen.

## Pieces

```mermaid
graph TD
    subgraph UI
        Scanner["Scanner.tsx<br/>(barcode scan)"]
        Dashboard["Dashboard.tsx"]
        MacroRing["MacroRing.tsx"]
        GuardrailRow["GuardrailRow.tsx"]
    end

    subgraph State
        Store["useStore.ts (zustand)"]
        IDB[("IndexedDB<br/>(idb-keyval)")]
        SyncQueue["syncQueue<br/>(offline retry)"]
    end

    subgraph Logic
        Guardrails["guardrails.ts<br/>(evaluateGuardrails)"]
        NutritionCalc["nutrition-calculator.ts<br/>(TDEE / macro targets)"]
    end

    subgraph Data
        OFF["open-food-facts.ts"]
        MockAPI["mock-api/ (json-server)<br/>local dev only"]
        RealAPI["world.openfoodfacts.org<br/>production"]
        Backend["backend/ Express API<br/>(auth, log sync)"]
    end

    Scanner -->|"getProductByBarcode()"| OFF
    OFF -->|"VITE_OFF_API_URL"| MockAPI
    OFF -->|default| RealAPI
    Scanner -->|"addFoodToLog()"| Store

    Dashboard -->|reads| Store
    Dashboard -->|"evaluateGuardrails(entry, log, user)"| Guardrails
    Dashboard --> MacroRing
    Dashboard --> GuardrailRow

    Store -->|"persist (debounced)"| IDB
    Store -->|"on failure"| SyncQueue
    Store -->|"logFood()"| Backend
    NutritionCalc -->|"tdee, macroTargets"| Store
```

## Flow: log a meal

The one path that matters — scan → commit → recompute → re-render. Guardrails
re-evaluate from the store's current state on every Dashboard render; there's no
separate "recompute DayState" step because `log`'s derived totals (`consumed`,
`checks`) are plain values computed inline during render, not cached state.

```mermaid
sequenceDiagram
    participant U as User
    participant S as Scanner.tsx
    participant OFF as open-food-facts.ts
    participant St as useStore (zustand)
    participant IDB as IndexedDB
    participant D as Dashboard.tsx
    participant G as guardrails.ts

    U->>S: scan barcode
    S->>OFF: getProductByBarcode(code)
    OFF-->>S: FoodItem
    U->>S: tap "Log food"
    S->>St: addFoodToLog(date, entry)
    St->>St: optimistic update (logs[date].entries)
    St->>IDB: debounced save (1s)
    St-->>D: state change (subscription)
    D->>D: recompute consumed totals from log.entries
    D->>G: evaluateGuardrails(entry, logBeforeEntry, user) per entry
    G-->>D: GuardrailCheck[] (allergy, macro, budget, timeline, nutrition, calorie_floor)
    D->>D: re-render MacroRing + GuardrailRow per flagged check
    D-->>U: updated ring + guardrail flags on screen
```

## Notes

- `guardrails.ts` is pure — no I/O, no store access. Dashboard supplies `logBeforeEntry`
  (today's log minus the entry being checked) so overage checks aren't double-counted
  against an entry already present in the log.
- Barcode lookup goes through `VITE_OFF_API_URL`: unset → real Open Food Facts API;
  set (see `docker-compose.mock.yml`) → local `mock-api/` json-server container.
- Offline: `addFoodToLog` always commits to the store + IndexedDB first; the backend
  call is best-effort and queues into `syncQueue` on failure, retried on `online`.
