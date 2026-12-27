---
status: current

checked:
  src/lib/guardrails.ts: 9095ef60ef94f4b0639c071ce4cf6d62c4f21be4
  DESIGN.md: 94673a80c51c13e638de66358b14633f37b527d9
  docs/PRD.md: e76137f7232e5a46e83915d06532fba21501431d
---
# Guardrails
Seven checks in one function (repo: src/lib/guardrails.ts#L183-L194). Pinned by golden cases and `guardrails/thresholds.json`.
- Allergy looks only at the product name (repo: src/lib/guardrails.ts#L43-L51).
- Thresholds are **Proposed**, not clinical standards (repo: src/lib/guardrails.ts#L53-L69).
- Conflict: `DESIGN.md` lets a user confirm an allergy away (repo: DESIGN.md#L303-L313); the PRD says no override (repo: docs/PRD.md#L102-L108). **The PRD wins.**
- Conflict: `DESIGN.md` defines the timeline check by prep time and deadline (repo: DESIGN.md#L291-L296); the code compares one meal's calories to the day (repo: src/lib/guardrails.ts#L114-L121). Open question for the owner.

See [[calorie-targets]].
