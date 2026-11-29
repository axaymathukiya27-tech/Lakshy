# Phase 05C-C2 — Root Cause & Authoritative Ownership Contract

- **Repository**: `D:\Lakshya\lakshya-admin` (`feature/titanium-ice-admin-redesign`)
- **Base HEAD**: `c20446d07987d3e109886ddc8ff7b4cb4136b140`

## 1. Reproduced Root Cause (`F-05C-002` / `F-05C-FINAL-01`)
- In Phase 05C-C1, `registrationController.register` passed `editionId` from `req.editionContext` into `registrationService.register(...)`.
- However, `registrationService.register` destructured only `({ userId, eventId, teamName, registrationData })`, dropping `editionId` and persisting `Registration`, `Team`, `Ticket`, and `Payment` documents with `editionId: null`.

## 2. Authoritative Ownership Contract
1. **Route → Middleware**: `resolveEditionContext` resolves `req.editionContext` (`x-edition-id` / `?editionId=` / active fallback when enabled), rejecting conflicting headers/queries (`400`) and invalid Bearer tokens (`401`).
2. **Controller → Service**: Controllers strip client-supplied `editionId` from `req.body` and pass server-validated `editionId`.
3. **Service → Database**:
   - `registrationService.register` validates `event.editionId` matches `editionId` (`400 EDITION_MISMATCH` if mismatched or unattributed in an edition-scoped request) and persists `resolvedEditionId` onto `Team`, `Registration`, `Ticket`, and `Payment`.
   - `Payment.js` includes additive optional `editionId` (`default: null`, indexed).
   - Legacy unattributed operations (`editionId: null` when `EDITION_ISOLATION_ENABLED=false`) remain preserved.

