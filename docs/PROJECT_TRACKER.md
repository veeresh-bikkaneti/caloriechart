# Project Tracker

Live status board. Every row traces to a Story in `docs/PRD.md` / `Backlog.md`.
Update the row for a task the moment you start it (In progress) and the same
edit that finishes it (Done) — never in a later cleanup pass.

## Currently in progress

Design approved. Phase 0 plan written (H4.1 to H4.4), waiting on plan review. Earlier notes follow.

None. Last batch (D2.6 calorie floor, D2.7 goal-configurable macro thresholds,
D2.8 budget weekly rollover) landed. D2.9 RED-S is blocked on `UserProfile.fatFreeMassKg`.
Next candidate: **O2.3 allergy declaration UI** (Not started).

## Board

| Epic | Feature | Story | Task | Status | Layer | Last updated |
|---|---|---|---|---|---|---|
| Onboarding | Account Registration | O1.1 Register w/ email+password | `pages/Register.tsx` | Done | UI | 2026-07-21 |
| Onboarding | Account Registration | O1.2 Reject invalid input | `pages/Register.tsx` validation | Done | UI | 2026-07-21 |
| Onboarding | Initial Profile Setup | O2.1 Capture stats+goal | TDEE/macro calc `lib/nutrition-calculator.ts` | Done | Backend | 2026-07-21 |
| Onboarding | Initial Profile Setup | O2.2 Select fitness goal | goal → macro targets | Done | Backend | 2026-07-21 |
| Onboarding | Initial Profile Setup | O2.3 Declare allergies | registration UI for `UserProfile.allergies` | Not started | UI | 2026-07-31 |
| Daily Loop | Food Logging | D1.1 Scan barcode | `components/scanner/Scanner.tsx` | Done | UI | 2026-07-21 |
| Daily Loop | Food Logging | D1.1 | mock-api json-server container | Done | Infra | 2026-07-31 |
| Daily Loop | Food Logging | D1.2 Log scanned item | `addFoodToLog` in `store/useStore.ts` | Done | Backend | 2026-07-21 |
| Daily Loop | Food Logging | D1.3 Unrecognized barcode | `getProductByBarcode` 404 → null | Done | Backend | 2026-07-21 |
| Daily Loop | Guardrail Evaluation | D2.1 Block on allergy | `lib/guardrails.ts` checkAllergy | Done | Backend | 2026-07-21 |
| Daily Loop | Guardrail Evaluation | D2.1-D2.5 | unit tests `guardrails.test.ts` (Vitest) | Done | Architecture-Scaffolding | 2026-07-31 |
| Daily Loop | Guardrail Evaluation | D2.2 Warn macro overage | `lib/guardrails.ts` checkMacro | Done | Backend | 2026-07-21 |
| Daily Loop | Guardrail Evaluation | D2.3 Block severe overage | `lib/guardrails.ts` checkMacro | Done | Backend | 2026-07-21 |
| Daily Loop | Guardrail Evaluation | D2.2/D2.3 | Flag macro thresholds `Proposed:` — heuristics, not clinical standards; extract named constants | Done | Backend | 2026-08-01 |
| Daily Loop | Guardrail Evaluation | D2.7 | `MACRO_THRESHOLDS` per-goal: maintain 10%/25%, bulk 50%/no-warn, cut fallback; all `Proposed:`; RD tag required to remove | Done | Backend | 2026-08-01 |
| Daily Loop | Guardrail Evaluation | D2.6 | `checkCalorieFloor` warns below gender floor (Proposed: 1200 F / 1500 M); `GuardrailCheckId` + `ARCHITECTURE.md` updated | Done | Backend | 2026-08-01 |
| Daily Loop | Guardrail Evaluation | D2.8 | `checkBudget` weekly rollover: over daily+weekly→block; `weeklyBudgetUSD` in `UserProfile`; `GuardrailContext` plumbed to `Dashboard.tsx` | Done | Backend | 2026-08-01 |
| Daily Loop | Guardrail Evaluation | D2.10 | `checkFitnessTimeline` warn-only pace check; Proposed: ACSM rates (0.75 kg/wk cut, 0.375 kg/wk bulk), N=3 min entries, 0.25 ratio floor; `GuardrailContext.weightHistory` added; maintain goal skipped | Done | Backend | 2026-08-01 |
| Daily Loop | Guardrail Evaluation | D2.4 Flag budget overage | `lib/guardrails.ts` checkBudget | Done | Backend | 2026-07-21 |
| Daily Loop | Guardrail Evaluation | D2.5 Block single-meal overage | `lib/guardrails.ts` checkTimeline | Done | Backend | 2026-07-21 |
| Daily Loop | Guardrail Evaluation | D2.1-D2.5 | wire `evaluateGuardrails` into `Dashboard.tsx` (was unused) | Done | UI | 2026-07-31 |
| Daily Loop | Dashboard | D3.1 Macro ring updates | `components/dashboard/MacroRing.tsx` | Done | UI | 2026-07-21 |
| Daily Loop | Dashboard | D3.1 | component tests `MacroRing.test.tsx` (RTL) | Done | Architecture-Scaffolding | 2026-07-31 |
| Daily Loop | Dashboard | D3.2 GuardrailRow per entry | `components/dashboard/GuardrailRow.tsx` | Done | UI | 2026-07-21 |
| Daily Loop | Dashboard | D3.2 | component tests `GuardrailRow.test.tsx` (RTL) | Done | Architecture-Scaffolding | 2026-07-31 |
| Daily Loop | (core loop) | O1.1, D1.2, D3.1 | E2E `tests/e2e/specs/core-loop.spec.ts` (Playwright) | Done | Architecture-Scaffolding | 2026-07-31 |
| Daily Loop | (core loop) | D1.1 | `docker-compose.mock.yml` (frontend + mock-api) | Done | Infra | 2026-07-31 |
| Daily Loop | (whole epic) | — | `docs/ARCHITECTURE.md` (component + sequence diagrams) | Done | Architecture-Scaffolding | 2026-07-31 |
| Daily Loop | (whole epic) | — | agile hierarchy split `docs/PRD.md` + `Backlog.md` | Done | Architecture-Scaffolding | 2026-07-31 |
| Progress | Body Metrics Tracking | P1.1 Log weight entry | no weight state in store, no page | Not started | Backend | 2026-07-21 |
| Progress | Body Metrics Tracking | P1.2 Weight trend chart | depends on P1.1 | Not started | UI | 2026-07-21 |
| Progress | Macro History | P2.1 Past days' macro totals | no history view | Not started | Backend | 2026-07-21 |
| Profile | Profile Management | F1.1 Edit stats+goal | `pages/Profile.tsx` | Done | UI | 2026-07-21 |
| Profile | Profile Management | F1.2 Email read-only | `pages/Profile.tsx` | Done | UI | 2026-07-21 |
| Profile | Data & Privacy | F2.1 Export data | not implemented | Not started | Backend | 2026-07-21 |
| Profile | Data & Privacy | F2.2 Delete account | not implemented | Not started | Backend | 2026-07-21 |
| Architecture & Hardening | Security & Quality | H1.1 Publish a clean code snapshot to GitHub | Branch `feature/initial-import`; PR waits on `main` being seeded | Done | Infra | 2026-12-27 |
| Architecture & Hardening | Security & Quality | H1.2 Verified token on every route in the C# services; retiring apps stay undeployed | Next routes trust `x-user-id` or a URL/body `userId`; vision-proxy has no auth | Not started | Backend | 2026-12-27 |
| Architecture & Hardening | Security & Quality | H1.3 Run guardrails before an entry is saved | `Dashboard.tsx` evaluates only after `addFoodToLog` | Not started | Backend | 2026-12-27 |
| Architecture & Hardening | Security & Quality | H1.4 Use one guardrail engine that checks ingredients for allergens | `lib/guardrails.ts` checks the product name only | Not started | Backend | 2026-12-27 |
| Architecture & Hardening | Security & Quality | H1.5 Fix offline sync so deletes and queued writes are not lost | client ID sent on delete; queue overwritten during replay | Not started | Backend | 2026-12-27 |
| Architecture & Hardening | Security & Quality | H1.6 Green checks for code we keep; C# API tests on Testcontainers | API tests need Postgres on 5432 | Not started | Infra | 2026-12-27 |
| Architecture & Hardening | Security & Quality | H1.7 Untrack IDE, database and generated files; tidy the root | `.vs/`, `*.db`, `graphify-out/`, loose test scripts | Not started | Infra | 2026-12-27 |
| Architecture & Hardening | Restructure | H2.1 Choose the canonical stack and approve the target design | Blocks H2.2 to H2.4 | Done | Architecture-Scaffolding | 2026-12-27 |
| Architecture & Hardening | Restructure | H2.2 Split the web app into a shell and feature microfrontends | After H2.1 | Not started | UI | 2026-12-27 |
| Architecture & Hardening | Restructure | H2.3 Split the backend into services with Clean Architecture layers | After H2.1 | Not started | Backend | 2026-12-27 |
| Architecture & Hardening | Restructure | H2.4 Connect services with domain events behind an event-bus port | After H2.3 | Not started | Architecture-Scaffolding | 2026-12-27 |
| Architecture & Hardening | Security & Quality | H1.8 Apply the cut/bulk adjustment to the daily calorie target | `Dashboard.tsx`, `lib/guardrails.ts` use raw `tdee` | Not started | Backend | 2026-12-27 |
| Architecture & Hardening | Agent Safety | H3.1 LLM wiki over the codebase | `raw/`, `wiki/`, linter | Done | Architecture-Scaffolding | 2026-12-27 |
| Architecture & Hardening | Agent Safety | H3.2 Enforced agent guardrails | `AGENTS.md`, checks, CI | Done | Infra | 2026-12-27 |
| Architecture & Hardening | Phase 0 Safety Net | H4.1 API tests use their own Testcontainers database | see phase 0 plan | Not started | Backend | 2026-12-27 |
| Architecture & Hardening | Phase 0 Safety Net | H4.2 Move the C# solution to .NET 10 | see phase 0 plan | Not started | Backend | 2026-12-27 |
| Architecture & Hardening | Phase 0 Safety Net | H4.3 Lint green for the React app | see phase 0 plan | Not started | UI | 2026-12-27 |
| Architecture & Hardening | Phase 0 Safety Net | H4.4 CI builds and tests kept code on every PR | see phase 0 plan | Not started | Infra | 2026-12-27 |
| Architecture & Hardening | Android and Web UI | H5.1 Android app built with .NET MAUI | Choose the approach, then amend the design | Not started | UI | 2026-12-27 |
| Architecture & Hardening | Android and Web UI | H5.2 Modern, responsive, accessible web UI on phone and desktop | Follows `DESIGN.md`; applies to every microfrontend | Not started | UI | 2026-12-27 |
