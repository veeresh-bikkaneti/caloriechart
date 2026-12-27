---
status: retiring

checked:
  nutritrack-web/app/api/goals/route.ts: 4e18710e0088607fc5efd70ee4e0d7c197f304f0
  vision-proxy/src/server.ts: 8777f283b8be522479cdb9986ce9f53bd1ab3e4b
---
# Retiring apps
`backend/`, `server/`, `nutritrack-web/`, `vision-proxy/`. Don't add features, don't deploy.
- Next.js routes believe an `x-user-id` header (repo: nutritrack-web/app/api/goals/route.ts#L33).
- The photo proxy forwards to the gateway with no login check (repo: vision-proxy/src/server.ts#L113-L124).

See [[known-gaps]].
