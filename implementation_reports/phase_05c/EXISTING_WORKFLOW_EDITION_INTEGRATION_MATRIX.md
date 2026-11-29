# Phase 05C — Existing Workflow Edition Integration Matrix

| Workflow | Route / Service | Integration Status |
| :--- | :--- | :--- |
| Command Centre & Action Centre | `/api/dashboard/command-centre` (`commandCentreService.js`) | **Edition-Scoped** (cache key `v2-05c:${editionId}`, edition overview metadata, lifecycle-aware alerts) |
| Event Portfolio | `/api/events` (`eventController.js`, `eventService.js`) | **Edition-Scoped** (list filter, server-stamped `editionId` on create, `assertRecordInEdition` on detail/edit/delete/toggle) |
| Registrations | `/api/registrations` (`registrationController.js`, `registrationService.js`) | **Edition-Scoped + Coordinator-Scoped** (`getAll` filter + `assertRecordInEdition` on `getOne`) |
| Orders & Finance | `/api/orders` (`orderController.js`, `orderService.js`) | **Edition-Scoped** (`getAll` filter + `assertRecordInEdition` on `getOne`) |
| Teams | `/api/teams` (`teamController.js`, `teamService.js`) | **Edition-Scoped** (`getAll` filter + `assertRecordInEdition` on `getOne`) |
| Analytics Overview | `/analytics-overview` (`AnalyticsOverview.jsx`) | **Preserved** (links and routes intact) |
| Users / Referrals / Certificates / Alumni | `/api/users`, `/api/referrals`, `/api/certificates`, `/api/alumni` | **Platform-Wide / Legacy Compatibility** (preserved without cross-edition claim) |

