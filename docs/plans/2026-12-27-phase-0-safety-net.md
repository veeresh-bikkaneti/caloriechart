# Phase 0: Safety Net Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Every check on the code we're keeping is green, on .NET 10, and CI says so on each PR.

**Architecture:** No restructuring and no new features. Fix why the API tests ignore their container, move the solution to .NET 10, clear the lint errors in kept code, then add a CI workflow. It's the smoke alarm we fit before knocking down walls.

**Tech Stack:** .NET 10 LTS, xUnit, Testcontainers (already referenced), Vite/React/TypeScript, Vitest, GitHub Actions.

**Spec:** `docs/architecture/2026-12-27-react-shell-csharp-services-design.md`, sections 8 and 9.

## Global Constraints
- Target framework `net10.0`. No new libraries.
- "Code we keep": `src/`, `tests/`, root configs, `backend-csharp/`, `scripts/`. Don't touch `backend/`, `server/`, `nutritrack-web/`, `vision-proxy/`.
- Follow `AGENTS.md`: tracker row In progress before a task, Done in the same commit that finishes it. Never merge.
- Don't edit guardrail files (`guardrails/`, `scripts/guardrails-check*`, `scripts/wiki_lint.py`, `.github/workflows/guardrails.yml`, `AGENTS.md`). CI goes in a new `ci.yml`.
- MediatR stays for now; it leaves in phase 1.
- Branch `chore/phase-0-safety-net` from `main`. One PR.

## Review Focus
- Docker isn't running when tests start: they should fail quickly with a Docker error, not hang. CI jobs carry `timeout-minutes` (Proposed: 15).
- The API starts with no connection string: it should stop at startup and name the missing key (Task 1).
- Login fails because the server is unreachable (no response body): the user sees the fallback text, not a blank or a crash (Task 3).
- The API returns `{ "error": "..." }` rather than `message`: the user sees that text (Task 3).
- Offline requests saved in IndexedDB before this change must still replay: the `SyncRequest` types change, the stored shape must not (Task 3).

## Before Task 1 (owner)
- [ ] Seed `main`, then merge in order: import PR, #11, #12, the plan PR. Merge commits, not squash.
- [ ] Approve installing the SDK: `winget install Microsoft.DotNet.SDK.10` (needed from Task 2).
- [ ] Docker Desktop running.

---

### Task 1: API tests use their own database

**Why it fails today:** `Program.cs:22` reads the connection string while the builder is still being set up. `ApiWebApplicationFactory` overrides it with `ConfigureAppConfiguration`, which arrives too late, so the app dials `127.0.0.1:5432` from `appsettings.Development.json`. Seven red tests, one well-meaning latecomer.

**Files:**
- Modify: `backend-csharp/tests/NutriTrack.Api.Tests/ApiWebApplicationFactory.cs`
- Create: `backend-csharp/tests/NutriTrack.Api.Tests/StartupConfigurationTests.cs`

**Interfaces:** Produces `ApiWebApplicationFactory(string connectionString)`, unchanged for callers.

- [ ] **Step 1: See the failure.** Run `dotnet test backend-csharp/tests/NutriTrack.Api.Tests`. Expected: 7 failed, `Failed to connect to 127.0.0.1:5432`.
- [ ] **Step 2: In `ConfigureWebHost`, set the same three keys with `builder.UseSetting(key, value)`** and delete the `ConfigureAppConfiguration` block. Host settings are visible when `Program.cs` reads them.
- [ ] **Step 3: Run again.** Expected: 7 passed. If not, stop and debug (superpowers:systematic-debugging); don't edit the tests to fit.
- [ ] **Step 4: Add the startup test** `Startup_WithoutConnectionString_NamesTheMissingKey`: build a `WebApplicationFactory<Program>` with `UseEnvironment("Production")` and `UseSetting("ConnectionStrings:NutriTrack", null)`, then:
  ```csharp
  var ex = Assert.ThrowsAny<Exception>(() => factory.CreateClient());
  Assert.Contains("ConnectionStrings:NutriTrack", ex.ToString());
  ```
- [ ] **Step 5: Run it.** Expected: 8 passed (`Program.cs:23` already throws; this pins it).
- [ ] **Step 6: Commit** `test: make API tests use the Testcontainers database`.

### Task 2: Move to .NET 10

**Files:**
- Create: `backend-csharp/global.json`
- Modify: the 8 `*.csproj` files under `backend-csharp/src` and `backend-csharp/tests`

- [ ] **Step 1: Add `global.json`:** `{ "sdk": { "version": "10.0.100", "rollForward": "latestFeature" } }`. Run `dotnet --version` in that folder. Expected: `10.0.x`.
- [ ] **Step 2: Set `<TargetFramework>net10.0</TargetFramework>`** in all 8 projects.
- [ ] **Step 3: Update packages** (latest 10.x on 2026-12-27): `Microsoft.EntityFrameworkCore`, `.Relational`, `.Design`, `Microsoft.AspNetCore.Authentication.JwtBearer`, `Microsoft.AspNetCore.Mvc.Testing` → `10.0.16`; `Npgsql.EntityFrameworkCore.PostgreSQL` → `10.0.4`. Leave other packages alone.
- [ ] **Step 4: Run** `dotnet test backend-csharp/NutriTrack.sln`. Expected: 115 passed, 0 failed (54 domain, 10 application, 43 infrastructure, 8 API).
- [ ] **Step 5: Check the model didn't drift:** `dotnet ef migrations has-pending-model-changes --project backend-csharp/src/NutriTrack.Infrastructure`. Expected: no changes. If `dotnet ef` is missing, ask before installing it.
- [ ] **Step 6: Commit** `build: move the C# solution to .NET 10`.

### Task 3: Lint green for kept code

Nine errors today, nearly all `any`.

**Files:**
- Create: `src/services/apiError.ts`, `src/services/apiError.test.ts`
- Modify: `src/pages/{Login,Profile,Register}.tsx`, `src/services/api.ts`, `src/types/index.ts`, `tests/e2e/pages/RegisterPage.ts`, `tests/e2e/specs/{auth,core-loop}.spec.ts`, `package.json`

**Interfaces:** Produces `apiErrorMessage(err: unknown, fallback: string): string`: for an axios error returns `response.data.message`, else `response.data.error`, else `fallback`.

- [ ] **Step 1: Write the failing tests:**
  ```ts
  const axiosError = (data?: object) => Object.assign(new Error('x'), { isAxiosError: true, response: data && { data } });
  it('prefers message', () => expect(apiErrorMessage(axiosError({ message: 'm', error: 'e' }), 'f')).toBe('m'));
  it('falls back to error', () => expect(apiErrorMessage(axiosError({ error: 'e' }), 'f')).toBe('e'));
  it('handles no response', () => expect(apiErrorMessage(axiosError(), 'f')).toBe('f'));
  it('handles non-errors', () => expect(apiErrorMessage('boom', 'f')).toBe('f'));
  ```
- [ ] **Step 2: Run** `npx vitest run src/services`. Expected: FAIL, module not found.
- [ ] **Step 3: Implement it** with `axios.isAxiosError`, and use it in the three pages (`catch (err)`), keeping each page's current fallback text. Profile and Register will now also show the server's `error` field; that's intended.
- [ ] **Step 4: Replace the remaining `any`s:**
  - `updateProfile(data: Partial<Pick<UserProfile, 'name'|'age'|'weight'|'height'|'gender'|'activityLevel'|'goal'>>)`
  - `SyncRequest` becomes a union on `type`, sharing `id`, `timestamp`, `retryCount`: `ADD_LOG` → `{ date: string; entry: MealEntry }`, `REMOVE_LOG` → `{ id: string }`, `UPDATE_PROFILE` → `Partial<UserProfile>`
  - `RegisterPage.register` takes a type listing exactly the fields it reads; drop the unused `expect` import
  - `auth.spec.ts:9`: delete the unused `loginPage`
  - `core-loop.spec.ts:27`: `getState: () => AppState` (type import from `src/types`)
- [ ] **Step 5: Set the script** `"lint": "eslint src tests vite.config.ts playwright.config.ts vitest.config.ts"`. The retiring apps drop out of scope; the rules stay exactly as strict.
- [ ] **Step 6: Run** `npm run lint && npm run build && npm test`. Expected: 0 errors (1 known hooks warning in `Scanner.tsx`), build succeeds, all tests pass with 2 expected fails.
- [ ] **Step 7: Commit** `fix: clear lint errors in the React app`.

### Task 4: CI

**Files:**
- Create: `.github/workflows/ci.yml`
- Modify: `Backlog.md`, `docs/PROJECT_TRACKER.md`

- [ ] **Step 1: Write `ci.yml`**, on `pull_request` and `push` to `main`, `permissions: contents: read`, `timeout-minutes: 15` per job:
  - job `web` (ubuntu-latest, Node 24, npm cache): `npm ci`, `npm run lint`, `npm run build`, `npm test`
  - job `dotnet` (ubuntu-latest, `actions/setup-dotnet@v4` with `global-json-file: backend-csharp/global.json`): `dotnet test backend-csharp/NutriTrack.sln`
- [ ] **Step 2: Push and open the PR.** Run `gh pr checks <n>`. Expected: `web`, `dotnet`, `guardrails` all pass.
- [ ] **Step 3: Prove it can go red:** push one commit with a deliberate failing assertion, confirm `web` fails, then `git revert` it (no force push).
- [ ] **Step 4: Mark H4.1 to H4.4 Done** in the board and commit `ci: build and test kept code on every PR`.
- [ ] **Step 5 (owner):** after merge, make `guardrails`, `web` and `dotnet` required checks on `main`.

## Not in phase 0
Playwright in CI (it needs the backend that phase 1 replaces), removing MediatR, and any behaviour fix (H1.3 to H1.8).

**Still open, needed before phase 1:** can one over-target meal be overridden; is "timeline" about calories or prep time and deadline; cut/bulk factors 0.85/1.15 or 0.8/1.1.
