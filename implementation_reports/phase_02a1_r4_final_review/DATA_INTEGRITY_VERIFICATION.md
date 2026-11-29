# Phase 02A.1-R4 — Data Integrity Verification

**Basis:** Supplied independent review summary, not a new execution or direct source inspection.

## Verified improvement

The reviewer reports that the atomic Team slot reservation combines the fence, lease and capacity predicate with the increment in a single database operation. The real MongoDB suite reportedly includes a passing stale-writer rejection test. This evidence applies to the reservation scenario tested; it does not establish that all related records remain consistent after every failure or competing workflow.

## Outstanding issue register

Severity is preserved as supplied by the reviewer. Proposed ownership and acceptance criteria below are planning recommendations, not assignments already made. The production gate classification is separate from the reviewer's suggested non-blocking batch classification.

| ID | Requirement / status | Severity (reviewer) | Proposed owner | Dependencies | Acceptance criteria |
|---|---|---|---|---|---|
| R4-D1 | Existing team counter initialization — unresolved | Medium | Public backend / database maintainer | Authoritative membership and payment semantics; existing-record inventory | Existing populated teams and new teams use correct authoritative counts; compatibility and reconciliation verified against isolated representative records; no silent count resets |
| R4-D2 | Counter consistency across applicable membership workflows — unresolved | High | Public backend fulfillment maintainer, with admin integration owner where applicable | R4-D1; complete write-path matrix; shared data contracts | Every applicable membership mutation preserves authoritative capacity and count consistency; cross-workflow and concurrent cases verified against actual persisted records |
| R4-D3 | Counter-decrement rollback evidence — partially verified | Low | QA / public backend maintainer | R4 recovery contract and isolated MongoDB test infrastructure | Failure tests exercise the actual rollback and assert final counter and associated record consistency; no unexpected mock errors counted as successful rollback |
| R4-D4 | Interrupted multi-document operation recovery — unresolved | Medium | Public backend / reliability maintainer | Durable recovery design; supported database topology; idempotency contract | Interrupted operations and retry/recovery cases establish consistent membership, registration, invitation, ticket and capacity state without relying solely on in-request cleanup |

## Evidence limitations

- `confirmedMemberCount` defaulting to zero or allowing missing fields does not demonstrate that existing populated teams are initialized correctly.
- The reviewer identifies additional member creation paths in checkout, registration and fulfillment that do not maintain this counter. Their applicability to the same invariant requires verification; the count cannot be assumed authoritative across workflows.
- The ticket-failure mock reportedly lacks `Team.findByIdAndUpdate`, causing a caught TypeError in the rollback path. The passing test therefore does not establish successful decrement rollback.
- Compensating actions and error logging do not establish durable recovery after process interruption.

## Disposition

All four items remain open. R4-D1, R4-D2 and R4-D4 require correctness evidence before production acceptance; R4-D3 requires completion of the corresponding rollback evidence. The reviewer severity ratings are retained, but release gating is not determined by those ratings alone. Independent admin and design planning can continue without assuming the public backend is release-ready.
