---
status: target
---
# Overview
One React shell with feature microfrontends, three C# services, events between them. **Approved design, not built.** Today the code is the [[web-app]] plus the [[retiring-apps]] and an early [[csharp-services]] solution.

```mermaid
graph TD
  Shell[React shell + remotes] --> GW[gateway]
  GW --> I[identity]
  GW --> N[nutrition]
  GW --> C[coaching]
  C -- evaluate --> N
  I -. events .-> N
  N -. events .-> C
```
