# 0001: Agent guardrails are code where possible
**Date:** 2026-12-27 · **Status:** Proposed (accepted when the owner merges)

**Context:** several agents work in this repo, and prose rules are easy to talk yourself past.
**Decision:** rules live in `AGENTS.md` with a named enforcer; checks use no new dependencies; thresholds are pinned; editing a guardrail needs a new ADR; decisions change by a superseding ADR, never by rewriting one.
**Consequence:** a little friction on purpose. These checks are advisory until required on `main`.
