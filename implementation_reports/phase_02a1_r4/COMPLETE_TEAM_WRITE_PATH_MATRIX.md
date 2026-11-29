# Complete Team Write-Path Matrix (Phase 02A.1-R4)

| Path | File & Lines | Classification | Capacity / Payment Invariant |
|---|---|---|---|
| `POST /api/teams/invite/verify` | `teams.controller.js:103-310` | Additional member acceptance | Atomic `Team.findOneAndUpdate` (`ownerId`, `inviteFence`, `expiresAt > now`, `confirmedMemberCount < maxPaidMembers`) + `verifyFence()` before `issueTicket()` |
| `POST /api/registrations/solo` & `/team` | `registrations.controller.js:24-201` | Free / zero-payable registration | Enforces `pricingSnapshot.subtotal === 0` (`402` if > 0) |
| `POST /api/checkout/prepare-payment` | `checkout.controller.js:465-542` | Initial paid checkout | Server-authoritative `calculateLineItem` + order creation |
| `POST /api/payment/razorpay/callback` & `/webhook` | `payment.controller.js:1020-1335` | Payment confirmation | HMAC-SHA256 `timingSafeEqual` + `WebhookEvent` idempotency |
| `ensureOrderFulfilled` | `fulfillmentService.js:331-692` | Order fulfillment / retry | Atomic order lock (`tryBeginFulfillment`) + idempotent registration/ticket creation |

