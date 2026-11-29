# Phase 05C — Edition Cloning & Readiness Report

- **Cloning Service**: `D:\Lakshya\lakshya-admin\server\src\services\editionCloneService.js`
  - **Allowlist**: `events`, `fees` (marked `pricingReviewed: false`), `registration_forms` (`EventField.fields`), `branding`.
  - **Denylist**: `users_and_accounts`, `participants`, `registrations`, `teams_and_memberships`, `orders_and_payments`, `transactions_and_refunds`, `tickets_and_qr_codes`, `attendance_logs`, `issued_certificates`, `historical_audit_logs`, `coordinator_assignments`.
  - **Public Isolation**: Cloned events are stored in `FestivalEdition.stagedEvents` so legacy public `events` queries never expose draft events and global `Event.slug` unique indexes never collide.
  - **Safety**: Server-side `previewHash` detects stale previews (`409`), and `cloneIdempotencyKey` sparse unique index prevents duplicate clones on retry/double-click.
- **Readiness Service**: `D:\Lakshya\lakshya-admin\server\src\services\editionReadinessService.js`
  - Evaluates `identity.metadata`, `dates.festival_window`, `dates.registration_window`, `timezone.valid`, `venue.configured`, `events.configured`, `events.pricing_reviewed`, `coordinators.assigned`, and `public.compatibility` (`unsupported` — explicitly non-blocking for admin operational readiness while surfacing public read-only status).

