# Event Data Flow and Ownership (B03)

## 1. Current Split-Brain Architecture
- **Public Server (`lakshya/server`)**: Reads events exclusively from static `lakshya/server/src/config/events.json` via `eventConfig.service.js`. MongoDB `Event` (`eventSchema.js`) is only written by `seedEvents.js`.
- **Admin Server (`lakshya-admin/server`)**: Reads and writes MongoDB `Event` (`models/Event.js`) via `eventService.js` and `EventForm.jsx`.
- **Result**: Admin event edits, creations, and registration toggles **never reach the public website**.

## 2. Authoritative Target Architecture
- **Single Source of Truth**: MongoDB `events` collection, preserving existing `_id` and `slug` identifiers so all historical `Registration`, `Order`, `Ticket`, and `IssuedCertificate` references remain intact.
- **Schema Unification**: Add `pricingConfig`, `participationConfig`, `teamCapacity`, `isFlagship`, `extraFields`, `rulebookUrl`, and `edition` to the shared `Event` contract.
- **Public Read Path**: `lakshya/server` queries MongoDB `Event` (`status: 'published'`) with short-lived caching, eliminating `events.json` at runtime.

