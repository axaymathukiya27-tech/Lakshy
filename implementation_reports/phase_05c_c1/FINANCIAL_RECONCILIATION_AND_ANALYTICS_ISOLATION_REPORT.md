# Phase 05C-C1 — Financial Reconciliation & Analytics Isolation Report (F-05C-003 & F-05C-004)

## 1. Financial Reconciliation (`F-05C-003`)
- `GET /api/orders/reconcile/report` (`orderController.getReconciliation` → `orderService.getReconciliationReport`) now receives `editionId` from `req.editionContext` and applies `$match: { editionId }` to `stuckOrders`, `orphanTransactions`, and `ordersMissingSuccessTx`.
- Verified in `phase05cEditions.test.js` that querying reconciliation under `edA` returns only `ordA` and excludes `ordB`.

## 2. Legacy Analytics, Event Insights & Event Summary (`F-05C-004`)
- `GET /api/analytics/dashboard` and `GET /api/analytics/events` (`routes/analytics.js`, `analyticsController.js`, `analyticsService.js`)
- `GET /api/admin/event-insights` (`routes/eventInsights.js`, `eventInsightsController.js`, `eventInsightsService.js`)
- `GET /api/admin/event-summary` (`routes/eventSummary.js`, `eventSummaryController.js`, `eventSummaryService.js`)
- Shared `eventRegistrationMetricsService.js` now filters `Event` by `editionId` and scopes `Team`, `Registration`, and `Transaction` aggregations to the edition's events; `eventId` cannot override `editionId`.
- Verified in `phase05cEditions.test.js`: `edA` analytics returns `totalEvents: 1, totalRevenue: 200`, cross-edition `eventId=evB` under `edA` returns `totalRegistrations: 0`, and `edB` event insights returns `count: 1`.

