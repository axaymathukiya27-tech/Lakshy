# Cross-Repository Architecture Review (B05)

## 1. Duplication & Divergence
- **13 Duplicated Mongoose Models**: Maintained separately in ESM (`lakshya/server`) and CommonJS (`lakshya-admin/server`) with breaking schema drift (`User.year` String vs Number, `Team.status` enum mismatch, `Order.itemsSnapshot.subtotal` vs `lineTotal`, `PaymentAuditLog` `created_at` vs `createdAt`).
- **Auth & RBAC**: `lakshya/server` uses 7d stateless JWT; `lakshya-admin/server` uses 15m/7d dual JWTs but `protect` skips DB lookup (breaking `isActive` and `assignedEvents`).

## 2. Recommended Ownership Boundaries (Without Merging Repos)
- **`lakshya/server` (Public & Participant Plane)**: Owns public catalog reads, participant auth/OTP, cart/checkout, Razorpay payments/webhooks, and participant profile/tickets.
- **`lakshya-admin/server` (Operations & CMS Plane)**: Owns admin/coordinator auth, event/CMS management, registration/team/ticket operations, attendance/QR, bulk email, certificates, and analytics.
- **Shared Contract**: Define a shared JSON-schema/Mongoose contract (or versioned internal package) for the 13 shared collections so both servers validate identical enums, field types, and indexes.

