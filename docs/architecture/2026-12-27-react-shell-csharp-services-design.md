# Design: React shell + C# services

**Date:** 2026-12-27
**Status:** Approved by owner 2026-12-27 (ADR 0002); section 11 still open
**Supersedes:** parts of `2026-07-03-nutritrack-v2-clean-architecture-design.md` (see section 12)

## 1. Why we're doing this

Right now the repo is a kitchen with five stoves: two frontends and three backends, each cooking a slightly different version of "how many calories can I eat". That's confusing for anyone, so don't feel bad if you got lost. We keep one stove per job.

**The goal:** one React app made of independently built pieces, talking to a few C# services that follow Clean Architecture and SOLID, stay loosely coupled, and share news through events.

**Goals**
- One place for each rule (auth, calorie targets, guardrails).
- A food that trips a guardrail is stopped *before* it is saved.
- Every phase ends with a working app.

**Non-goals (for this restructure)**
- New features: password reset, history view, data export, native mobile, health-platform sync.
- Migrating data. **Assumption:** there is no production data. Tell us if that's wrong, because it changes phase 1.
- Cloud deployment. Docker Compose on one machine is the finish line here.

**Anti-goals (this would mean we failed, even if it compiles)**
- A "distributed monolith": services that must all be up for a user to log a sandwich.
- Two guardrail engines again.
- Deleting an old app before its replacement can do the same job.

## 2. Constraints

- Target **.NET 10 (LTS)**. .NET 9, which the solution uses today, left support on 2026-11-10. Only the .NET 8 and 9 SDKs are installed on the dev machine, so install 10 first.
- **MediatR 13+** is dual-licensed (free community tier under a revenue cap, paid above it). **MassTransit 9** is commercial. We avoid both, see section 3. Check the vendors' current terms if you'd rather keep MediatR.
- Feature branches and pull requests only.
- The repository is public: no secrets, no business strategy in docs.

## 3. Approaches considered

| Approach | Upside | Cost |
|---|---|---|
| **A. Three services, reached in phases** (picked) | Matches the microservice goal; each phase ships | A broker, a gateway and three databases for one developer |
| B. Modular monolith with an in-process event bus | Far less to run; same code boundaries | Not the microservices you asked for |
| C. One service per concept (six or more) | Very fine-grained | Mostly plumbing, very little product |

A starts life looking like B (one process, clean module borders) and splits in phase 3. If running it feels like herding cats, stopping after phase 2 still leaves a clean app.

**Smaller calls**
- **Commands and queries:** plain handler interfaces registered in DI, replacing MediatR. It's a few lines and no licence.
- **Broker:** RabbitMQ with the official client behind our own `IEventBus`. **Proposed.**
- **Gateway:** YARP, serving REST. **Proposed.**
- **Microfrontends:** runtime Module Federation (`@module-federation/vite`). Build-time workspace packages are simpler, but they aren't independently deployable, which is the point of a microfrontend. **Proposed.**

## 4. Who owns what

```
Browser: shell + mfe-logging, mfe-progress, mfe-profile, mfe-coaching
                     |
                  gateway
      +--------------+--------------+
   identity       nutrition      coaching
      |              |              |
   own DB          own DB         own DB
      +------------ event bus ------+
```

| Service | Owns |
|---|---|
| **identity** | Accounts, login, body stats, goal, calorie and macro targets, subscriptions and Stripe |
| **nutrition** | Food search and barcode lookup, food logs, **guardrails, allergies, food budget**, weight, exercise |
| **coaching** | LLM providers and BYOK, photo scan, meal suggestions, fridge inventory |

Allergies live in **nutrition**, not on the identity profile. A safety rule should never wait for a message to arrive.

Coaching never re-implements guardrails. It asks nutrition (`POST /guardrails/evaluate`) before showing a suggestion. This is the one direct service-to-service call. If nutrition doesn't answer, coaching shows **no suggestion**: fail closed.

## 5. Decisions

### 5.1 One calorie formula

Today there are three: the web calculator (cut ×0.8, bulk ×1.1), the Node backend (0.85 / 1.15) and the C# protocol (`weight × 24`, 0.8 / 1.15). Worse, the live app compares your food against **maintenance** calories, so "cut" doesn't cut.

- Mifflin-St Jeor, in the identity domain, behind `IDietProtocol`.
- The stored target **includes the goal adjustment**. No more raw TDEE on the dashboard.
- **Proposed:** keep the web calculator's factors and macro splits (they have tests). Owner to confirm.
- `UserGoals` gains age, height, gender and activity level.

### 5.2 Food log contract

`id` (UUID made by the client), `localDate`, `mealType`, `quantity`, `foodRef` (barcode, catalogue id or manual), `name`, `calories`, `protein`, `carbs`, `fat`, `costUsd?`, `ingredients?`, `allergens?`, `overriddenChecks[]`.

It is a snapshot: if the food database changes tomorrow, yesterday's lunch doesn't. The client-made id means a retried request can't create a twin, and an offline delete knows exactly what to delete.

API: `POST /food-logs`, `GET /food-logs?date=`, `DELETE /food-logs/{id}`, `POST /guardrails/evaluate`.

### 5.3 Guardrails

One engine, in the nutrition domain, one class per check (add a check without touching the others).

| Check | Result | Can the user override? |
|---|---|---|
| Allergy match | blocked | **No** (PRD D2.1; this wins over `DESIGN.md`, which lets a user confirm it away) |
| Ingredients unknown, user has allergies | warning "couldn't check" | Yes |
| Macro overage, severe | blocked | Yes, with confirm (PRD D2.3) |
| Single meal over the daily target | blocked | **Proposed:** no. Open question 1 |
| Budget, calorie floor, pace | as today | Never stops a log, except over both budgets: **Proposed:** override with confirm |

- Unknown is never "pass". A manual entry with no ingredients has not been cleared of peanuts.
- Allergen matching reads ingredients and allergen tags, not just the product name.
- `POST /food-logs` returns **409** with the failed checks. The client either stops or resends with `overriddenChecks`.
- Existing threshold numbers move over unchanged and keep their `Proposed:` tags.

**Offline:** the browser keeps a small allergy pre-check, only as an early warning. An offline entry is shown as **"not checked yet"**. On sync, if the server answers 409, the entry stays on screen marked red with the reason, is left out of totals, and waits for the user to delete or (where allowed) confirm it. Nothing disappears silently.

### 5.4 Sign-in

- Email and password in identity. Firebase Auth goes away.
- Tokens travel in **httpOnly, Secure, SameSite=Strict cookies**. State-changing calls also need a custom header (CSRF belt and braces).
- **ES256 key pair:** identity signs; other services only verify, with issuer and audience checks **on**. No shared secret that lets any service mint users.
- **Proposed:** 15-minute access token, 7-day rotating refresh token, rate limit of 100 requests per 15 minutes per client (the Node backend's current setting), tighter on login.
- A user id always comes from the verified token, never from a header, URL or body.
- Stripe webhooks are trusted only after signature verification.

### 5.5 Data

One Postgres server, three databases: `nutritrack_identity`, `nutritrack_nutrition`, `nutritrack_coaching`. No cross-database queries. The old `nutritrack` database is left untouched, which also avoids today's clash between the Node and C# schemas.

### 5.6 Events

| Event (v1) | From | To |
|---|---|---|
| `UserRegistered` | identity | nutrition, coaching |
| `TargetsChanged` | identity | nutrition |
| `FoodLogged`, `FoodLogRemoved` | nutrition | coaching |
| `WeightRecorded` | nutrition | identity (recalculate targets) |
| `SubscriptionChanged` | identity | coaching |

Each message carries `eventId`, `version`, `occurredAt`, `userId`.

- **Outbox:** the event is saved in the same transaction as the change, then published. No "saved but nobody heard".
- **Consumers are idempotent** (they remember processed `eventId`s) and ignore anything older than what they already have. Ordering is not guaranteed.
- **Proposed:** 5 attempts with exponential backoff, then a dead-letter queue. Outbox polled every second.

Account and profile are both in identity, so registration stays one transaction. Targets reach nutrition a moment later; until then the dashboard says "Setting up your targets" instead of inventing 2000.

### 5.7 Timeouts and async (all **Proposed**)

| Call | Timeout | On failure |
|---|---|---|
| Browser → gateway | 10 s | Food logs go to the offline queue |
| Coaching → nutrition | 3 s | No suggestion shown |
| Food database lookup | 5 s | Offer manual entry |
| LLM and photo scan | 60 s | Clear error, user retries |

Every .NET call is `async` all the way down and passes the `CancellationToken`. `.Result` and `.Wait()` are how a kitchen deadlocks: two cooks each waiting for the other's pan.

### 5.8 Microfrontends

- **Shell** owns routing, layout, design tokens, the signed-in session, the API client and an error boundary per remote.
- Remotes never import each other. They share types through `contracts`, and talk through the URL or a tiny shell event bus.
- `useStore.ts` splits: session to the shell, logs and the sync queue to logging, weight to progress, profile to profile.
- `react`, `react-dom`, `react-router-dom` and `zustand` are shared singletons.
- Components call a feature hook; the hook calls a port; HTTP and IndexedDB sit behind the port. No more store importing axios.
- A remote that fails to load within 10 s (**Proposed**) shows a retry card. The rest of the app carries on.

## 6. Target layout

```
apps/
  shell/  mfe-logging/  mfe-progress/  mfe-profile/  mfe-coaching/
packages/
  ui/  contracts/
services/
  identity/  nutrition/  coaching/    each: Domain, Application, Infrastructure, Api, tests
  gateway/
tests/e2e/
docs/
docker-compose.yml
```

Dependencies point inward: Api → Infrastructure → Application → Domain. Domain depends on nothing. An architecture test fails the build if that's broken.

## 7. Where everything goes

| Today | Lands in |
|---|---|
| `src/` Login, Register | shell |
| `src/` Dashboard, Scanner | mfe-logging |
| `src/` Profile | mfe-profile |
| `src/` SkeletonDemo, `skeletonApi.ts` | dropped |
| `nutritrack-web` home, marketing | shell |
| `nutritrack-web` charts | mfe-progress |
| `nutritrack-web` scan, result, meal | mfe-coaching |
| `nutritrack-web` upgrade | mfe-profile |
| Next routes: analytics, weight, exercises, food search (USDA), barcode | nutrition |
| Next routes: goals, users/profile, stripe checkout and webhook | identity |
| Next routes: mealplan/suggest, vision/scan | coaching |
| `backend/` auth | identity |
| `backend/` food, logs, quality score | nutrition |
| `server/` auth and stripe / meals | identity / nutrition |
| `vision-proxy/` scan | coaching. Its `/api/gateway` forwarder is dropped |
| C# `LlmGateway`, providers | coaching |
| C# `Subscriptions`, `Identity`, `UserProfile` | identity |
| C# `FoodLogs` | nutrition |
| `mock-api/` | stays, for frontend tests |
| `backend/`, `server/`, `nutritrack-web/`, `vision-proxy/` | removed once their rows above work |

## 8. Phases

Each phase is its own plan and pull request (or a few). Each ends with green checks and a runnable app.

| # | Ships | Done when |
|---|---|---|
| 0 | Safety net: seeded `main`, CI, .NET 10, API tests on Testcontainers | CI green on the code we keep |
| 1 | **One vertical slice** in the C# solution: register, targets, log food, guardrail, dashboard | An end-to-end test passes against C#; `src/` no longer needs `backend/` |
| 2 | Rest of identity and nutrition: search, barcode, weight, exercise, billing | Old routes for these are removed |
| 3 | Split into services: gateway, broker, outbox, three databases | Stop coaching; logging still works |
| 4 | Shell and remotes | One remote rebuilds and deploys alone |
| 5 | Coaching: meal planner, scan, BYOK | The four old apps are deleted |

**Until phase 5, do not deploy `nutritrack-web`, `server/` or `vision-proxy/`.** They don't verify who is calling. We remove them rather than patch them.

## 9. Testing

- Domain: unit tests for every guardrail, including "unknown" and override rules.
- API: integration tests with Testcontainers Postgres (and RabbitMQ from phase 3), so nobody needs a local database running. (The API tests have this wired but ignore it today; phase 0 fixes that.)
- Events: publish twice, deliver out of order, kill the broker mid-write.
- Frontend: Vitest per remote; a contract test against the API's OpenAPI file.
- End to end: Playwright for register → log → blocked → dashboard, plus one offline-then-sync run.

## 10. Risks

| Risk | What we do |
|---|---|
| The plumbing outgrows the product | Stop-and-review after phase 2 |
| Porting loses behaviour | Write the test against old behaviour first |
| Two apps drift while we port | No new features in the retiring apps |
| Health thresholds are still guesses | Keep `Proposed:` tags; qualified review before real users |

## 11. Open questions

1. **Single meal bigger than the whole day's target:** can the user override? The PRD says blocked; it doesn't say "never". Draft says no override. Also, `DESIGN.md` defines this "timeline" check by prep time and deadline, not meal calories. Which is it?
2. **Calorie factors:** the web calculator says cut ×0.8 / bulk ×1.1, but only its test uses it. Users get the Node backend's 0.85 / 1.15 today. Which do we keep?

Left to the builder: class names, folder details inside a layer, the CI provider's YAML, UI component layout.

## 12. What changes from the July 3 design

- REST behind a gateway replaces the GraphQL layer. **Proposed**; say so if GraphQL still matters.
- Bounded contexts become three deployable services; LLM Gateway lives inside coaching.
- MediatR is dropped; .NET 9 becomes .NET 10.
- Kept: Clean Architecture layering, `IDietProtocol`, tracking dimensions, deterministic safety checks that no LLM can talk its way past.
