# Phase 05C — Public Active-Edition Compatibility Contract

- **Public Repository**: `D:\Lakshya\lakshya` (unmodified / read-only in Phase 05C).
- **Current Public Discovery**: `lakshya/server/src/controllers/events.controller.js` reads from `eventConfig.service.js`, and `lakshya/server/src/models/eventSchema.js` enforces a global unique index on `slug`.
- **Safe Compatibility Bridge**:
  - `editionId` added as an **optional** field (`default: null`) on shared operational models (`Event`, `Registration`, `Team`, `Order`, `Transaction`, `Ticket`), preserving 100% compatibility with legacy public writes.
  - Cloned/draft edition events are stored in `FestivalEdition.stagedEvents` so legacy public queries never expose draft or future-edition events.
  - `editionConfig.publicSyncSupported` is `false`; UI and Readiness Checklist explicitly display `Admin-Only (Public Read-Only)` and `unsupported` so administrative operational activation is never misrepresented as a public website switch.
- **Future Public Integration Requirements**:
  1. Public backend resolves authoritative active edition from `FestivalEdition.findOne({ isActiveOperational: true })`.
  2. Public payment callbacks/webhooks resolve `editionId` from the immutable `Order` / `Transaction` record, never from the current active pointer.
  3. Event `slug` uniqueness transitions from global to compound `{ editionId, slug }` only after public event discovery is edition-aware.

