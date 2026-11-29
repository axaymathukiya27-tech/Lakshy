# File Change and Rollback Register (Phase 02A.1-R2)
- **Modified**:
  - `d:\Lakshya\lakshya\server\src\controllers\teams.controller.js`
  - `d:\Lakshya\lakshya\server\src\tests\phase02a1Security.test.js`
- **Created**:
  - `d:\Lakshya\lakshya\server\src\tests\phase02a1Concurrency.test.js`
- **Rollback**: `git checkout -- server/src/controllers/teams.controller.js server/src/tests/phase02a1Security.test.js` and delete `server/src/tests/phase02a1Concurrency.test.js`.

