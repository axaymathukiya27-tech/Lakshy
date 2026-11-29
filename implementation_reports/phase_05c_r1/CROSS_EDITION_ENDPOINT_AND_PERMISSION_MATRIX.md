# Phase 05C-R1 — Cross-Edition Endpoint & Permission Matrix

**Date:** 2026-11-28  
**Scope:** Source-reviewed endpoint isolation/authz matrix for Phase 05C. Status reflects code inspection, not live runtime execution.

## Legend
- **PASS**: edition context and/or isolation assertion present as expected.
- **FAIL**: missing edition context/assertion creates cross-edition access or mutation risk.
- **N/A / Declared**: platform-wide or legacy compatibility; must not claim edition isolation.

| Surface | Method/Route | Auth / Role | Edition Context | Record-in-Edition Assertion | Status | Evidence / Notes |
|---|---|---|---|---|---|---|
| Editions list | `GET /api/editions` | protect + `admin,coordinator` | No `resolveEditionContext`; service scopes coordinator by assigned events | N/A (service filter) | **PASS** | `routes/editions.js`, `editionService.listEditions` |
| Edition detail | `GET /api/editions/:id` | protect + `admin,coordinator` | N/A (ID-targeted) | service checks coordinator assignment | **PASS** | `editionService.getEditionDetail` |
| Edition readiness | `GET /api/editions/:id/readiness` | protect + `admin` | N/A | none beyond admin role | **PASS (role)** | superadmin passes authorize; no coordinator scope needed |
| Edition create/update/lifecycle/clone | `POST/PATCH /api/editions...` | protect + `superadmin` | N/A | N/A | **PASS** | routes enforce superadmin; service blocks archived/protected fields |
| Migration discovery/dry-run | `GET /migration/discovery`, `POST /migration/dry-run` | protect + `superadmin` | N/A | N/A | **PASS (scoped)** | No HTTP apply/rollback routes exposed; apply/rollback exist in service only |
| Command Centre | `GET /api/dashboard/command-centre` | protect + `admin,superadmin` | `resolveEditionContext` | N/A (aggregate scoped) | **PASS** | cache key includes editionId/role/range/eventId; DRAFT/ARCHIVED suppress live ops alerts |
| Events list/detail | `GET /api/events`, `/api/events/:id` | public (no protect) | `resolveEditionContext` | detail asserts record-in-edition | **PASS with observation** | public-capable route; optional token hydration in middleware. No coordinator-specific event filter in list. |
| Events mutations | `POST/PUT/DELETE/PATCH toggle` `/api/events...` | protect + `admin` + readOnlyAdmin + verifyAdminPassword | `resolveEditionContext` | existing record asserted on update/delete/toggle; create stamps editionId from context | **PASS** | `editionId` stripped from body on create/update |
| Registrations list/detail | `GET /api/registrations`, `/:id` | protect + `admin,coordinator` | `resolveEditionContext` | `getOne` asserts record-in-edition | **PASS** | service filters by editionId |
| Registrations mutations | `POST /`, `PATCH /:id/cancel`, `DELETE /:id`, `POST /:id/resend-email`, `PATCH /:id/mark-attendance` | protect + role-specific; admin write-guarded | **Missing** `resolveEditionContext` | **Missing** | **FAIL** | F-05C-002: cross-edition mutation possible by ID while in different edition context |
| Orders list/detail/reconcile | `GET /api/orders`, `/:id`, `/reconcile/report` | protect + `admin` | `resolveEditionContext` | `getOne` asserts record-in-edition | **FAIL (reconcile)** | F-05C-003: controller does not pass `editionId` from context to reconciliation service; report may aggregate cross-edition data |
| Orders mutations | `POST /:id/retry-fulfillment`, `POST /:id/force-fulfill`, `PATCH /:id/refund` | protect + `admin` + readOnlyAdmin + verifyAdminPassword | **Missing** `resolveEditionContext` | **Missing** | **FAIL** | F-05C-002 |
| Teams list/detail | `GET /api/teams`, `/:id` | protect + `admin,coordinator` | `resolveEditionContext` | `getOne` asserts record-in-edition | **PASS** | service filters by editionId |
| Teams mutations | `DELETE /:id/members/:userId`, `PATCH /:id/cancel` | protect + `admin` + readOnlyAdmin + verifyAdminPassword | **Missing** `resolveEditionContext` | **Missing** | **FAIL** | F-05C-002 |
| Analytics | `GET /api/analytics/*` | protect + `admin` | **Missing** | **Missing** | **FAIL** | F-05C-004: legacy analytics not edition-scoped; can aggregate cross-edition data |
| Event insights/summary | `GET /api/admin/event-insights`, `/api/admin/event-summary` | protect + `admin` | **Missing** | **Missing** | **FAIL** | F-05C-004 |
| Payments/Tickets/Export/Attendance | various | protect + role-specific | **Missing** | **Missing** | **Declared / Risk** | Not in Phase 05C edition-scoped matrix; some are operational/financial surfaces that can expose cross-edition records when edition selected. |
| Users/Referrals/Certificates/Alumni/Hackathon/Mail/Audit logs | various | protect + role-specific | **Missing** | **Missing** | **Declared N/A** | Platform-wide or legacy compatibility as reported, but should remain explicitly documented; audit logs have `editionId` field but routes are not edition-filtered. |

## Key Observations
1. **Edition-aware read paths are stronger than mutation paths.** The main 05C gap is missing edition context/assertion on admin mutation routes for registrations/orders/teams.
2. **Coordinator isolation is service/middleware-assisted but incomplete.** `resolveEditionContext` only checks coordinator assignment when a requested edition ID is present (F-05C-001).
3. **Legacy analytics surfaces were not brought into edition isolation.** Command Centre is scoped; older analytics endpoints are not.
4. **No edition isolation claim should be made for undeclared platform-wide endpoints.** UI/Docs should be explicit.
