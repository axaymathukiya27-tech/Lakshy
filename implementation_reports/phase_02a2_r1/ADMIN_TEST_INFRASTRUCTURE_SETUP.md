# Admin Test Infrastructure Setup (Phase 02A.2-R1)
- **Runner**: Native `node --test src/tests/*.test.js` (`npm test` in `D:\Lakshya\lakshya-admin\server`).
- **Isolated DB Helper**: `d:\Lakshya\lakshya-admin\server\src\tests\helpers\isolatedMongo.js` (CommonJS) spawns local `mongod.exe` on `127.0.0.1:<freePort>` with temp `dbPath` and unique `lakshya_admin_test_<hex>` DB name.

