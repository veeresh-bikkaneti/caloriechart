# NutriTrack PRD (Agile Hierarchy)

> Source: restructured from `PRD_COMPLETE.md` (v2.0, full commercial scope), scoped down to
> the root Vite/React app (`src/`) — what's actually implemented or realistically next, not
> the full aspirational feature set (AI Chef, social, device sync, etc. stay in
> `PRD_COMPLETE.md` as future phases).
>
> Status per story lives in `Backlog.md`, not duplicated here.

Epics: **Onboarding** · **Daily Loop** · **Progress** · **Profile**

---

## Epic: Onboarding

Get a new user from "never used the app" to "has an account and a goal".

### Feature: Account Registration

**Story O1.1 — Register with email and password**

```
Given I am a new visitor on /register
When I submit a valid name, email, and password
Then an account is created
And I am redirected to the dashboard at "/"
```

**Story O1.2 — Reject invalid registration input**

```
Given I am on /register
When I submit an email already in use, or a password that fails validation
Then registration is rejected
And I see an inline error explaining why
```

### Feature: Initial Profile Setup

**Story O2.1 — Capture physical stats and goal at signup**

```
Given I am registering
When I enter age, weight, height, gender, and activity level
Then my TDEE and macro targets are calculated from Mifflin-St Jeor
And stored on my profile for use in the daily loop
```

**Story O2.2 — Select a fitness goal**

```
Given I am registering
When I choose "lose weight", "maintain", or "gain muscle"
Then my calorie target is adjusted relative to TDEE for that goal
```

**Story O2.3 — Declare allergies (gap: no UI yet)**

```
Given I am registering
When I list foods I'm allergic to
Then those allergies are stored on my profile
And used by the allergy guardrail when I log food
```

---

## Epic: Daily Loop

The core repeating action: find food, log it, see the day update.

### Feature: Food Logging

**Story D1.1 — Scan a barcode to identify food**

```
Given I open the scanner
When I scan a product barcode
Then the app looks up the product via Open Food Facts
And shows its name, calories, and macros before I confirm logging it
```

**Story D1.2 — Log a scanned food item**

```
Given a product has been scanned and matched
When I tap "Log food"
Then it's added to today's log with quantity 1
And the scanner resets for the next scan
```

**Story D1.3 — Handle unrecognized barcodes**

```
Given I scan a barcode with no match in Open Food Facts
Then I see a "not found" state
And no entry is added to my log
```

### Feature: Guardrail Evaluation

**Story D2.1 — Block on allergy match**

```
Given I have "peanut" listed as an allergy
When I log a food whose name contains "peanut"
Then the allergy guardrail returns status "blocked"
And the entry is flagged red with no override
```

**Story D2.2 — Warn on macro overage**

```
Given today's logged calories plus this meal exceed my TDEE by Proposed: 10-25% (product heuristic, not a clinical standard)
Then the macro guardrail returns status "warning" (amber)
And I can still log the meal
```

**Story D2.3 — Block on severe macro overage**

```
Given today's logged calories plus this meal exceed my TDEE by Proposed: more than 25% (product heuristic, not a clinical standard)
Then the macro guardrail returns status "blocked"
And I must override to confirm before logging
```

**Story D2.4 — Flag budget overage without blocking**

```
Given I have a daily budget set
And this meal's cost pushes today's spend over that budget
Then the budget guardrail returns status "warning" showing the overage amount
And never blocks the log
```

**Story D2.5 — Block a single meal exceeding the full daily target**

```
Given a single meal's calories alone exceed my full daily calorie target
Then the timeline guardrail returns status "blocked"
```

**Story D2.6 — Block or warn when daily calories fall below minimum floor**

```
Given I am logging a meal
When today's total logged calories (including this meal) would land below
  Proposed: 1,200 kcal (female) / 1,500 kcal (male) — weight-loss prescription
  lower bound per 2013 AHA/ACC/TOS/NHLBI guideline, not a hard clinical floor;
  RD sign-off required before production values are finalised
Then the calorie-floor guardrail returns status "warning"
And I can still log the meal (no hard block — user may be under medical supervision)
```

**Story D2.7 — Goal-configurable macro overage thresholds**

```
Given my profile goal is "bulk", "maintain", or "cut"
When the macro overage guardrail evaluates a meal
Then the warn/block thresholds are keyed to my goal:
  - bulk: Proposed: suppress or widen block threshold (deliberate surplus is correct behaviour)
  - maintain: Proposed: current 10% warn / 25% block (product heuristics, not clinical standards)
  - cut: Proposed: TBD — overeating on a cut is suboptimal but not dangerous
All thresholds must be named constants marked Proposed: with source attribution.
Requires RD review before final values ship.
```

### Feature: Dashboard

**Story D3.1 — See today's macro ring update after logging**

```
Given I just logged a meal
Then the MacroRing on the dashboard recomputes consumed vs. target
And re-renders without a page reload
```

**Story D3.2 — See guardrail results per logged entry**

```
Given a meal was logged with one or more guardrail warnings
Then each GuardrailRow for that entry shows its status icon, check name, and message
```

---

## Epic: Progress

Track change over time. **Not yet implemented** — no weight/exercise state exists in
`useStore.ts` today. Scoped here so it isn't lost, tracked as "Not started" in Backlog.

### Feature: Body Metrics Tracking

**Story P1.1 — Log a weight entry**

```
Given I am on a (future) Progress page
When I enter today's weight
Then it's saved with today's date
And appears in a weight history list
```

**Story P1.2 — See a weight trend chart**

```
Given I have 2+ weight entries
Then I see a line chart of weight over time
```

### Feature: Macro History

**Story P2.1 — See past days' macro totals**

```
Given I have logged meals on previous days
When I open Progress
Then I see a per-day breakdown of calories and macros consumed
```

---

## Epic: Profile

Manage the account and its settings.

### Feature: Profile Management

**Story F1.1 — Edit physical stats and goal**

```
Given I am on /profile
When I change weight, height, activity level, or goal and save
Then my profile updates
And future macro targets recalculate from the new values
```

**Story F1.2 — Email is read-only**

```
Given I am on /profile
Then the email field is disabled and cannot be edited
```

### Feature: Data & Privacy (gap: not implemented)

**Story F2.1 — Export my data**

```
Given I am on /profile
When I request a data export
Then I receive all my logs and profile data as JSON
```

**Story F2.2 — Delete my account**

```
Given I am on /profile
When I confirm account deletion
Then my account and all associated data are permanently removed
```
