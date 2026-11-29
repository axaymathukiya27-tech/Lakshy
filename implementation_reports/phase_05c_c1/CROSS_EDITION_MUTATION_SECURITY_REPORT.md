# Phase 05C-C1 — Cross-Edition Mutation Security Report (F-05C-002)

## Protected Mutation Inventory

| Surface | Routes Protected | Enforcement |
| :--- | :--- | :--- |
| **Events** | `POST /`, `PUT /:id`, `DELETE /:id`, `PATCH /:id/toggle-registration` | `resolveEditionContext` + `assertRecordInEdition` + `editionId` stripped from body & stamped from server context |
| **Registrations** | `POST /`, `PATCH /:id/cancel`, `DELETE /:id`, `POST /:id/resend-email`, `PATCH /:id/mark-attendance` | `resolveEditionContext` + `assertRecordInEdition` (`404` on cross-edition mismatch) + body `editionId` stripped |
| **Orders** | `POST /:id/retry-fulfillment`, `POST /:id/force-fulfill`, `PATCH /:id/refund` | `resolveEditionContext` + `assertRecordInEdition` (`404` on cross-edition mismatch) |
| **Teams** | `DELETE /:id/members/:userId`, `PATCH /:id/cancel` | `resolveEditionContext` + `assertRecordInEdition` (`404` on cross-edition mismatch) |

## Verification Evidence
- Cross-edition `DELETE /api/registrations/:regB`, `PATCH /api/teams/:teamB/cancel`, and `PATCH /api/orders/:ordB/refund` while selecting `edA` all returned HTTP `404` and verified `regB` still exists, `teamB.status === 'active'`, and `ordB.status === 'pending'`.

