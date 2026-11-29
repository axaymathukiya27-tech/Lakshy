# Phase 05B — Operational Action Centre Rules

Thresholds are centralized in `server/src/config/actionCentreConfig.js` and evaluated deterministically in `computeActionCentreAlerts()` inside `server/src/services/commandCentreService.js`.

| Rule ID Prefix | Category | Severity | Condition | Resolution Target |
| :--- | :--- | :--- | :--- | :--- |
| `cap-over-<eventId>` | `capacity` | `critical` | `Event.capacity > 0` and `capacityPercent > 100` | `/events/:id/edit` |
| `cap-critical-<eventId>` | `capacity` | `high` | `95 <= capacityPercent <= 100` | `/events/:id/edit` |
| `cap-near-<eventId>` | `capacity` | `warning` | `80 <= capacityPercent < 95` | `/events/:id/edit` |
| `deadline-<eventId>` | `deadline` | `high` | `isRegistrationOpen === true` and `0 < registrationDeadline - now <= 24h` | `/registrations` |
| `upcoming-<eventId>` | `schedule` | `info` | `0 < eventDate - now <= 48h` | `/events/:id/edit` |
| `coord-missing-<eventId>` | `staffing` | `high` | `isRegistrationOpen === true` and 0 referenced `User` coordinators have `isActive: true` | `/coordinators` |
| `pay-inconsistency-<orderMongoId>` | `payments` | `critical` | `superadmin` only: `Order` with `status === 'success'` and empty/missing `registrationIds` (`<orderMongoId>` = immutable `String(Order._id)`) | `/orders` |

Alerts are sorted deterministically by severity (`critical` → `high` → `warning` → `info`) and then `id`.

