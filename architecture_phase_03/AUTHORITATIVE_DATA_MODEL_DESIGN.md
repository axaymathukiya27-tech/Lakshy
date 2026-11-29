# Authoritative Data Model Design (Phase 03)

## 1. Operational vs. CMS vs. Historical Data
- **Operational (Mutable, Transactional)**: `User`, `Registration`, `Team`, `TeamMember`, `Ticket`, `Order`, `Transaction`, `WebhookEvent`, `OtpVerification`.
- **CMS (Versioned, Draft/Publish)**: `Edition`, `SiteConfig`, `Event` (presentation fields), `Sponsor`, `FAQ`, `ScheduleItem`, `CoreMember`, `MediaAsset`, `ContentRevision`.
- **Immutable / Historical**: `Order.itemsSnapshot`, `Registration.pricingSnapshot`, `PaymentAuditLog`, `AuditLog`, `IssuedCertificate`. Editing an `Event` price never mutates existing `Registration.pricingSnapshot` or `Order.itemsSnapshot`.

