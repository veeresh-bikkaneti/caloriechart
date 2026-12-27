# Source notes: Karpathy, "LLM Wiki"
URL: https://gist.github.com/karpathy/442a6bf555914893e9891c11519de94f
Read: 2026-12-27. Notes in our words, not a copy.

- Instead of re-retrieving from raw documents on every question, an LLM builds and keeps up a persistent, interlinked markdown wiki.
- Three layers: raw sources (immutable), the wiki (LLM-written), the schema (e.g. CLAUDE.md or AGENTS.md).
- Operations: ingest, query (good answers get filed back), lint (contradictions, stale claims, orphans, missing links).
- index.md is the catalogue; log.md is an append-only timeline.
- The idea file says the exact structure and tooling are for each project to choose.
