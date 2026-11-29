# Event and Operational Workflow Architecture (Phase 03)
- **Event Lifecycle**: `draft` -> `published` -> `archived`, with `EventTemplate` cloning and bulk status/registration toggles.
- **Price & Rule Immutability**: Editing `Event.pricingConfig` only affects new checkouts; existing `Registration.pricingSnapshot` and `Order.itemsSnapshot` remain immutable.
- **Membership Consistency**: Integrate `teamConsistency.service.js` (`reconcileTeamCount`, `recoverInterruptedTeamInvite`) into admin team cancellation/removal and scheduled reconciliation jobs.

