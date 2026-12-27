# Backlog

Status per story from `docs/PRD.md`. Values: **Not started** / **In progress** / **Done**.

## Epic: Onboarding

| Story | Status | Notes |
|---|---|---|
| O1.1 Register with email and password | Done | `pages/Register.tsx` |
| O1.2 Reject invalid registration input | Done | `pages/Register.tsx` |
| O2.1 Capture physical stats and goal at signup | Done | TDEE/macro calc in `lib/nutrition-calculator.ts` |
| O2.2 Select a fitness goal | Done | goal field wired to macro targets |
| O2.3 Declare allergies | Not started | type field exists (`UserProfile.allergies`), no registration UI |

## Epic: Daily Loop

| Story | Status | Notes |
|---|---|---|
| D1.1 Scan a barcode to identify food | Done | `components/scanner/Scanner.tsx` |
| D1.2 Log a scanned food item | Done | `addFoodToLog` in `store/useStore.ts` |
| D1.3 Handle unrecognized barcodes | Done | `getProductByBarcode` returns null on 404 |
| D2.1 Block on allergy match | Done | `lib/guardrails.ts` checkAllergy |
| D2.2 Warn on macro overage | Done | `lib/guardrails.ts` checkMacro |
| D2.3 Block on severe macro overage | Done | `lib/guardrails.ts` checkMacro |
| D2.4 Flag budget overage without blocking | Done | `lib/guardrails.ts` checkBudget — note: D2.8 extended this with a block tier when both daily and weekly caps are exceeded |
| D2.5 Block single meal exceeding daily target | Done | `lib/guardrails.ts` checkTimeline |
| D2.6 Minimum daily kcal floor guardrail | Done | `checkCalorieFloor` warns (not blocks) when total+pending < gender floor; Proposed: 1200 kcal female / 1500 kcal male (2013 AHA/ACC/TOS); fires on every partial day — trigger condition (end-of-day?) open for RD |
| D2.7 Goal-configurable macro overage thresholds | Done | `MACRO_THRESHOLDS` per goal: maintain Proposed 10%/25%, bulk Proposed 50%/no-warn, cut Proposed DECISION REQUIRED (maintain fallback); all constants tagged `Proposed:` |
| D2.8 Budget weekly-rollover guardrail | Done | `checkBudget`: under daily → pass; over daily + under weekly → warning; over both → block; `weeklyBudgetUSD` added to `UserProfile`; caller supplies `GuardrailContext.weeklySpentUSD` (prior-days-in-ISO-week) |
| D2.9 RED-S energy availability floor | Not started | **Blocked** — needs `UserProfile.fatFreeMassKg` (or body-fat estimate). Threshold: 30 kcal/kg FFM/day validated for female athletes; male threshold unsettled — do not hard-code one value. Re-scope when FFM field lands. |
| D2.10 Fitness timeline linear-pace check | Done | `checkFitnessTimeline` in `lib/guardrails.ts` — warn-only ratio check (actualRate / plannedRate); no-op when fewer than N weight entries (Proposed: N=3); planned rate from ACSM recs (Proposed: 0.75 kg/wk cut, 0.375 kg/wk bulk); maintain goal skipped. Warn fires when actualRate < plannedRate × 0.25 (Proposed). Caller supplies `GuardrailContext.weightHistory`. |
| D3.1 Macro ring updates after logging | Done | `components/dashboard/MacroRing.tsx` |
| D3.2 GuardrailRow shows status per entry | Done | `components/dashboard/GuardrailRow.tsx` |

## Epic: Progress

| Story | Status | Notes |
|---|---|---|
| P1.1 Log a weight entry | Not started | no weight state in store, no page |
| P1.2 See a weight trend chart | Not started | depends on P1.1 |
| P2.1 See past days' macro totals | Not started | no history view, only "today" in store |

## Epic: Profile

| Story | Status | Notes |
|---|---|---|
| F1.1 Edit physical stats and goal | Done | `pages/Profile.tsx` |
| F1.2 Email is read-only | Done | `pages/Profile.tsx` |
| F2.1 Export my data | Not started | |
| F2.2 Delete my account | Not started | |

## Epic: Architecture & Hardening

| Story | Status | Notes |
|---|---|---|
| H1.1 Publish a clean code snapshot to GitHub | Done | Branch `feature/initial-import`; PR waits on `main` being seeded |
| H1.2 Verified token on every route in the C# services; retiring apps stay undeployed | Not started | Next routes trust `x-user-id` or a URL/body `userId`; vision-proxy has no auth |
| H1.3 Run guardrails before an entry is saved | Not started | `Dashboard.tsx` evaluates only after `addFoodToLog` |
| H1.4 Use one guardrail engine that checks ingredients for allergens | Not started | `lib/guardrails.ts` checks the product name only |
| H1.5 Fix offline sync so deletes and queued writes are not lost | Not started | client ID sent on delete; queue overwritten during replay |
| H1.6 Green checks for code we keep; C# API tests on Testcontainers | Not started | API tests need Postgres on 5432 |
| H1.7 Untrack IDE, database and generated files; tidy the root | Not started | `.vs/`, `*.db`, `graphify-out/`, loose test scripts |
| H2.1 Choose the canonical stack and approve the target design | Done | Blocks H2.2 to H2.4 |
| H2.2 Split the web app into a shell and feature microfrontends | Not started | After H2.1 |
| H2.3 Split the backend into services with Clean Architecture layers | Not started | After H2.1 |
| H2.4 Connect services with domain events behind an event-bus port | Not started | After H2.3 |
| H1.8 Apply the cut/bulk adjustment to the daily calorie target | Not started | dashboard and guardrails compare against maintenance TDEE |
| H3.1 LLM wiki over the codebase | Done | `raw/`, `wiki/`, `scripts/wiki_lint.py`; waits on review |
| H3.2 Enforced agent guardrails | Done | `AGENTS.md`, `scripts/guardrails-check.mjs`, CI; make the job required to block merges |
| H4.1 API tests use their own Testcontainers database | Not started | Phase 0, `docs/plans/2026-12-27-phase-0-safety-net.md` |
| H4.2 Move the C# solution to .NET 10 | Not started | Phase 0, `docs/plans/2026-12-27-phase-0-safety-net.md` |
| H4.3 Lint green for the React app | Not started | Phase 0, `docs/plans/2026-12-27-phase-0-safety-net.md` |
| H4.4 CI builds and tests kept code on every PR | Not started | Phase 0, `docs/plans/2026-12-27-phase-0-safety-net.md` |
| H5.1 Android app built with .NET MAUI | Not started | Choose the approach, then amend the design |
| H5.2 Modern, responsive, accessible web UI on phone and desktop | Not started | Follows `DESIGN.md`; applies to every microfrontend |
