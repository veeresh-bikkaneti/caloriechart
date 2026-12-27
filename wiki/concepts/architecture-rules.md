---
status: current

checked:
  vite.config.ts: ecc0b2aa759864ebec43234312aa8e312e296f71
---
# Architecture rules
- Inward-only C# references and no I/O in UI or state, checked by `scripts/guardrails-check.mjs`.
- The vite dev proxy still points at two different backends (repo: vite.config.ts#L22-L31).
- Full rule table: `AGENTS.md`. Related: [[csharp-services]], [[web-app]].
