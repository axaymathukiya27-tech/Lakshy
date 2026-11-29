# Registration & Payment Flow (Phase 02A.1)

1. **Free / Zero-Payable Events (`subtotal === 0`)**: `POST /api/registrations/solo` and `/team` compute `pricingSnapshot` via `calculateLineItem(event, input)` and confirm registration + issue ticket.
2. **Paid Events (`subtotal > 0`)**: `soloRegister` and `teamRegister` now reject with `402`. Paid registrations must flow through `POST /api/checkout/prepare-payment` -> Razorpay -> `POST /api/payment/razorpay/callback` or `POST /api/payment/razorpay/webhook` (HMAC-SHA256 verified + `WebhookEvent` idempotent).

