# Phase 05C — Complete Data Ownership Matrix

| Model / Collection | Scope | Existing Unique Indexes | Edition Attribution | Public Consumer Risk & Compatibility |
| :--- | :--- | :--- | :--- | :--- |
| `User` (`users`) | **Platform-wide** | `email` | None (global identity) | Shared auth; multi-edition participation supported |
| `FestivalEdition` (`festival_editions`) | **Authoritative Edition** | `slug`, partial `isActiveOperational: true`, sparse `cloneIdempotencyKey` | Self | Admin-only; `stagedEvents` isolated from `events` |
| `MigrationJournal` (`migration_journals`) | **Admin Migration** | `migrationId` | `targetEditionId` | Admin-only |
| `Event` (`events`) | **Edition-specific** | `slug` (preserved global) | Optional `editionId` (indexed) | Legacy public queries do not filter `editionId`; drafts stay in `stagedEvents` |
| `EventField` (`eventfields`) | **Via Event** | `eventId` | Derived via `Event` | Preserved |
| `Registration` (`registrations`) | **Edition-specific** | `(userId, eventId)` | Optional `editionId` (indexed) | Additive optional field; safe for legacy public writes |
| `Team` (`teams`) | **Edition-specific** | — | Optional `editionId` (indexed) | Additive optional field |
| `TeamMember` (`teammembers`) | **Via Team** | `(teamId, userId)` | Derived via `Team` | Preserved |
| `Order` (`orders`) | **Edition-specific / Mixed** | — | Optional `editionId` + `editionAttributionStatus` (`single \| mixed \| unattributed`) | Mixed-edition orders not forced into single edition; snapshots preserved |
| `Transaction` (`transactions`) | **Edition-specific** | `transaction_id` | Optional `editionId` (indexed) | Preserved `created_at` / `amount` |
| `Ticket` (`tickets`) | **Edition-specific** | `ticketId` | Optional `editionId` (indexed) | QR codes & historical tickets preserved |
| `HackathonTeam` (`hackathonteams`) | **Edition-specific** | `(eventId, leaderId)` | Optional `editionId` (indexed) | Admin-only |
| `AuditLog` (`auditlogs`) | **Platform + Edition** | — | Optional `editionId` (indexed) | Edition activity filtered by `editionId` |
| `Payment`, `IssuedCertificate`, `ReferralCodeMapping`, `BulkEmailJob`, `AlumniSubmission`, `PaymentAuditLog` | **Platform / Legacy** | Existing preserved | Unchanged in 05C | Explicitly documented compatibility boundary |

