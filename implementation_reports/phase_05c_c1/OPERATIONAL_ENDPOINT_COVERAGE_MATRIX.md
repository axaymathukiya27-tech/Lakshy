# Phase 05C-C1 — Operational Endpoint Coverage Matrix

| Surface | Edition Context | Mutation / Read Protection | Classification |
| :--- | :---: | :--- | :--- |
| `/api/editions/*` | Self / Service | Superadmin-only writes; coordinator read-scoped to assigned events | **Edition Management** |
| `/api/dashboard/command-centre` | `resolveEditionContext` | Edition-scoped cache & aggregations + lifecycle-aware Action Centre | **Edition-Scoped** |
| `/api/events`, `/api/events/:id` | `resolveEditionContext` | List filtered; `POST` stamps server `editionId`; `PUT/DELETE/toggle` assert `assertRecordInEdition`; invalid Bearer -> `401` | **Edition-Scoped** |
| `/api/registrations`, `/:id`, mutations | `resolveEditionContext` | List filtered + coordinator scoped; `getOne`, `register`, `cancel`, `delete`, `resendEmail`, `markAttendance` assert record/event edition | **Edition-Scoped** |
| `/api/orders`, `/:id`, `/reconcile/report`, mutations | `resolveEditionContext` | List & reconciliation report filtered; `getOne`, `retryFulfillment`, `forceFulfill`, `markRefunded` assert record edition | **Edition-Scoped** |
| `/api/teams`, `/:id`, mutations | `resolveEditionContext` | List filtered; `getOne`, `removeMember`, `cancelRegistration` assert record edition | **Edition-Scoped** |
| `/api/analytics/dashboard`, `/api/analytics/events` | `resolveEditionContext` | Scoped across `Event`, `Registration`, `Team`, `Order`, `Transaction`, `Ticket` | **Edition-Scoped** |
| `/api/admin/event-insights`, `/api/admin/event-summary` | `resolveEditionContext` | Scoped via `eventRegistrationMetricsService` (`eventId` cannot override `editionId`) | **Edition-Scoped** |
| `/api/users`, `/api/referrals`, `/api/certificates`, `/api/alumni`, `/api/audit-logs`, `/api/mail`, `/api/export`, `/api/payments`, `/api/tickets`, `/api/hackathon`, `/api/attendance` | Legacy / Platform-Wide | Preserved in compatibility mode (`EDITION_ISOLATION_ENABLED=false`); not claimed as edition-isolated in UI | **Platform-Wide / Deferred Compatibility** |

