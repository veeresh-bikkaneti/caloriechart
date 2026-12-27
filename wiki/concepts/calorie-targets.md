---
status: current

checked:
  backend/src/utils/nutritionCalculator.ts: 3f726e0d0721847507da710fa67257d6d8735813
  src/lib/nutrition-calculator.ts: a5f5de7787d5fd3743c0eed21a8a99566cb91f99
  backend-csharp/src/NutriTrack.Domain/DietProtocols/MacroOnlyProtocol.cs: fd415ef1dc2fe427e64117080797014b1e8f8bd3
  src/pages/Dashboard.tsx: 00632b99fa46adc79fc42b08d1d4352ec42f803f
---
# Calorie targets
| Where | Cut / bulk factor |
|---|---|
| Node backend, **what users get today** (repo: backend/src/utils/nutritionCalculator.ts#L38-L42) | 0.85 / 1.15 |
| Web calculator, used only by its test (repo: src/lib/nutrition-calculator.ts#L11-L14) | 0.8 / 1.1 |
| C# protocol, weight × 24 (repo: backend-csharp/src/NutriTrack.Domain/DietProtocols/MacroOnlyProtocol.cs#L11-L16) | 0.8 / 1.15 |

The dashboard compares against raw TDEE (repo: src/pages/Dashboard.tsx#L13), so the goal never changes the calorie target. Story H1.8. See [[guardrails]].
