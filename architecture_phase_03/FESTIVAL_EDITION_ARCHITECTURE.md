# Festival Edition Architecture (Phase 03)
- **Global Records**: `User`, `MediaAsset`, `EventTemplate`, `IssuedCertificate` (cross-edition).
- **Edition-Scoped Records (`editionId`)**: `Edition` (`isActivePublic: Boolean`, `status: 'draft'|'published'|'archived'`), `Event`, `Sponsor`, `FAQ`, `ScheduleItem`, `CoreMember`, `SiteConfig`, `Registration`, `Order`, `Team`, `Ticket`.
- **Cloning**: `POST /api/editions/:id/clone` deep-copies `Event`, `Sponsor`, `FAQ`, `ScheduleItem`, and `SiteConfig` into a new `draft` edition without copying `Registration`, `Order`, or `Ticket` records.

