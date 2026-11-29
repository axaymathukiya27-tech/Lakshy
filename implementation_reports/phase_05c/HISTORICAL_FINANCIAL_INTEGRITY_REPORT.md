# Phase 05C — Historical Financial Integrity Report

- **Preserved Snapshots**: `Order.itemsSnapshot`, `Registration.pricingSnapshot`, `Transaction.amount`, `Transaction.created_at`, `Order.totalAmount`, and `Order.status` are never recalculated or overwritten by edition attribution or cloning.
- **Mixed-Edition Order Protection**: `editionMigrationService.js` inspects `Order.itemsSnapshot` across target editions; mixed-edition orders are flagged `editionAttributionStatus: 'mixed'` with `editionId: null` rather than forced into a single edition.
- **Payment Callback & Lifecycle Safety**: Closing or archiving an edition prevents new draft/config mutations while preserving historical order/transaction visibility and Phase 05B verified revenue definitions.
- **Migration Financial Check**: Verified in `phase05cEditions.test.js` (`capturedRevenueTotal: 400` identical before migration, after apply, and after rollback).

