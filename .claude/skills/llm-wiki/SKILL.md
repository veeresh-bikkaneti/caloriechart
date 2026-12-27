---
name: llm-wiki
description: Use when answering questions about this codebase, adding a source to raw/, updating wiki/ after a code change, or linting the wiki.
---

# LLM wiki (Karpathy pattern)

Three layers: `raw/` (sources, never edited), `wiki/` (you write and maintain it), `AGENTS.md` plus this file (the schema).

**Query:** read `wiki/index.md`, then the page, then only the cited files. If the page didn't answer, fix the page in the same PR.

**Ingest:** add one new file in `raw/` → summary in `wiki/sources/` → update the affected entity and concept pages → update `wiki/index.md` → append `## [YYYY-MM-DD] ingest | Title` to `wiki/log.md`.

**After a code change:** `python scripts/wiki_lint.py`. For a STALE page, re-read the cited lines, fix the text, then `python scripts/wiki_lint.py --refresh <page>`.

**Citations:** outside facts `(source: raw/file.md)`; code facts `(repo: path#L1-L9)`. Every page starts with `status: current | target | retiring`.

Never put secrets, personal data or local paths in `raw/` or `wiki/`.
