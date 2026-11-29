# Key Source Checks (Static)

## Port 5100
- `server/.env`: `PORT=5100`
- `server/.env.example`: `PORT=5100`
- `server/src/server.js`: `process.env.PORT || 5100`
- `server/src/services/sesMailService.js`: `SERVER_BASE_URL || 'http://localhost:5100'`
- `client/vite.config.js`: proxies `/api`, `/uploads` to `http://localhost:5100`
- `client/.env`, `client/.env.example`: 5100 comments
- Repo scan for `localhost:5000`/`:5000`: no matches (see `port_5000_scan.txt`)

## Edition Context / Isolation
- `resolveEditionContext`: header/query conflict 400; invalid ObjectId 400; unknown 404; coordinator assignment checked only when requestedId present; isolation-enabled fallback picks active edition without coordinator check.
- `assertRecordInEdition`: throws 404 when active edition context exists and record editionId missing/mismatched.
- Routes with `resolveEditionContext`: dashboard command-centre, events (all), registrations GETs, orders GETs/reconcile, teams GETs.
- Mutation routes missing `resolveEditionContext`: registrations cancel/delete/resend/markAttendance/register; orders retry/forceFulfill/refund; teams removeMember/cancel.

## Lifecycle / Safety
- `FestivalEdition` partial unique index on `isActiveOperational:true`; sparse unique `cloneIdempotencyKey`.
- `updateEdition` blocks status/isActiveOperational/sourceEditionId/cloneIdempotencyKey changes; ARCHIVED blocked.
- `transitionEditionLifecycle` enforces allowed transitions, readiness for READY/ACTIVE, explicit handover, 11000 handling.
- Clone uses server previewHash, stale preview 409, stagedEvents isolation.
- Migration apply guarded by `ALLOW_ISOLATED_MIGRATION=true` and non-srv/prod URI check; dry-run no-mutation; rollback skips post-migrated modified docs.

## Command Centre
- Cache key `v2-05c:${editionId||legacy}:${viewerRole}:${range}:${from}:${to}:${eventId||all}`; cache cleared on edition update/lifecycle.
- Payment inconsistency alert id: `pay-inconsistency-${String(ord._id)}`.
