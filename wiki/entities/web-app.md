---
status: current

checked:
  src/components/scanner/Scanner.tsx: 15d6cee15eaf768ec7a7ed00cef42444627dd955
  src/pages/Dashboard.tsx: 00632b99fa46adc79fc42b08d1d4352ec42f803f
  src/store/useStore.ts: 180e1b8617715da97a15a9c033ed50f66ee93d05
---
# Web app (`src/`)
- Scanning saves straight to the log (repo: src/components/scanner/Scanner.tsx#L65); [[guardrails]] run later, on the dashboard (repo: src/pages/Dashboard.tsx#L76).
- The store imports IndexedDB directly (repo: src/store/useStore.ts#L2). That is baselined debt under [[architecture-rules]].
- Offline requests are replayed and the queue is then replaced (repo: src/store/useStore.ts#L114-L138).
