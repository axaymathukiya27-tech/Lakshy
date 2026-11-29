# Phase 05B — Alert Identifier Contract Verification (NB-3)

## 1. Inspected Sources
- `D:\Lakshya\lakshya-admin\server\src\services\commandCentreService.js` (lines 610–622)
- `D:\Lakshya\lakshya-admin\client\src\features\command-centre\ActionCentrePanel.jsx`
- `D:\Lakshya\lakshya-admin\server\src\models\Order.js`
- `D:\Lakshya\implementation_reports\phase_05b\ACTION_CENTRE_RULES.md`
- `D:\Lakshya\implementation_reports\phase_05b\API_CONTRACT.md`

## 2. Determination
`commandCentreService.js` constructs payment-inconsistency alert IDs as:
```js
id: `pay-inconsistency-${String(ord._id)}`
```
MongoDB `Order._id` is the **correct authoritative stable identifier**:
1. **Consistency across all rules**: All event-scoped rules (`cap-over-<eventId>`, `cap-critical-<eventId>`, `cap-near-<eventId>`, `deadline-<eventId>`, `upcoming-<eventId>`, `coord-missing-<eventId>`) likewise use immutable MongoDB document `_id` strings.
2. **Stability & Uniqueness**: `Order._id` is guaranteed immutable, non-null, and unique per document, preventing collisions or undefined IDs.
3. **Security / Non-Exposure**: An opaque 24-hex ObjectId exposes no restricted financial or personal data and is suitable as a deduplication key for future notification systems.
4. **Documentation Alignment**: Updated `D:\Lakshya\implementation_reports\phase_05b\ACTION_CENTRE_RULES.md` to specify `pay-inconsistency-<orderMongoId>` (`String(Order._id)`).

## 3. Regression Test Added
Added test `NB-3: produces stable, unique, collision-free alert identifiers across repeated evaluations and multiple orders` in `D:\Lakshya\lakshya-admin\server\src\tests\phase05bCommandCentre.test.js`, asserting:
- Identical alert ID arrays across repeated evaluations (cache cleared between calls).
- Zero ID collisions across all alerts and between multiple broken `Order` documents.
- Strict `/^pay-inconsistency-[a-f0-9]{24}$/` format compliance.

