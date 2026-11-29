# Phase 05C — Endpoint-to-Edition Policy Matrix

| Endpoint Group | Policy | Enforcement |
| :--- | :--- | :--- |
| `/api/editions/*` | **Edition Management** | `protect` + `authorize('admin','coordinator')` for reads (coordinator scoped to assigned events); `authorize('superadmin')` for create/update/lifecycle/clone/migration |
| `/api/dashboard/command-centre` | **Explicitly Edition-Scoped** | `resolveEditionContext` + cache key includes `editionId` + `v2-05c` + role + range + eventId |
| `/api/events`, `/api/events/:id` | **Edition-Scoped (with optional compatibility)** | `resolveEditionContext` filters list, stamps `editionId` from server context on create, and `assertRecordInEdition` (`404`) on detail/update/delete/toggle |
| `/api/registrations`, `/api/registrations/:id` | **Edition-Scoped + Coordinator-Scoped** | `resolveEditionContext` filters `getAll` and `assertRecordInEdition` on `getOne` |
| `/api/orders`, `/api/orders/:id` | **Edition-Scoped Financial** | `resolveEditionContext` filters `getAll` and `assertRecordInEdition` on `getOne` |
| `/api/teams`, `/api/teams/:id` | **Edition-Scoped** | `resolveEditionContext` filters `getAll` and `assertRecordInEdition` on `getOne` |
| `/api/users`, `/api/referrals`, `/api/alumni`, `/api/certificates` | **Platform-Wide / Legacy Compatibility** | Global user identities & legacy templates preserved without cross-edition claim |

