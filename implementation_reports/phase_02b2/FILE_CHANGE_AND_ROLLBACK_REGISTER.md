# File Change and Rollback Register (Phase 02B.2)
- **Modified**:
  - `d:\Lakshya\lakshya\server\src\models\ReferralMapping.js` (removed duplicate `normalizedReferralCode` index)
  - `d:\Lakshya\lakshya\server\src\tests\helpers\isolatedMongo.js` (Windows `SIGTERM` + `fs.rmSync` lifecycle fix)
  - `d:\Lakshya\lakshya\server\src\tests\infraSmokeAndR3.test.js` (15s timeout for real-DB bcrypt + concurrency test)
- **Rollback**: `git checkout --` on the 3 files above.

