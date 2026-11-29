# Pricing Real-Module Verification (R1-D)
- `phase02a1Security.test.js` imports `calculateLineItem` directly from `../services/pricing/pricingEngine.service.js` and verifies:
  1. `free` mode (`subtotal === 0`)
  2. `per_person` mode (`2 * 150 = 300`)
  3. `per_team` mode (flat `500`)
  4. `slab` mode (`3` members -> `350`)
  5. `earlyBird` mode (active deadline -> `300`)
- Legacy `pricingEngine.test.js` (22/22) preserved untouched.

