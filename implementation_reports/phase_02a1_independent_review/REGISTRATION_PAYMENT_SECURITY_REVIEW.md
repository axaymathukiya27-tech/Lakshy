# Registration & Payment Security Review (REVIEW-03)
- **`soloRegister` & `teamRegister`**: Both compute `pricingSnapshot = calculateLineItem(event, input)` server-side and reject `subtotal > 0` with HTTP `402`. Free (`subtotal === 0`) registrations remain functional.
- **Checkout & Webhooks**: Razorpay HMAC-SHA256 signature verification (`crypto.timingSafeEqual`) and `WebhookEvent` idempotency remain intact.
- **Event Split-Brain**: `lakshya/server` still reads `events.json` (by design for Phase 02A.1; migration deferred to Phase 03).

