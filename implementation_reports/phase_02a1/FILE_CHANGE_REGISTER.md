# File Change Register (Phase 02A.1)

| File | Change Type | Purpose |
|---|---|---|
| `d:\Lakshya\lakshya\server\src\routes\coreMembers.routes.js` | Modified | Added `authenticate`, `requireAdmin`, Multer `fileSize` (2 MB) & `fileFilter` (ISS-001) |
| `d:\Lakshya\lakshya\server\src\routes\alumni.routes.js` | Modified | Added `requireAdmin` to `GET /submissions` (ISS-011) |
| `d:\Lakshya\lakshya\server\src\controllers\registrations.controller.js` | Modified | Added `pricingSnapshot.subtotal > 0` -> `402` guard in `soloRegister` & `teamRegister` (ISS-003) |
| `d:\Lakshya\lakshya\server\src\tests\phase02a1Security.test.js` | Created | Real-module `supertest` & `pricingEngine.service.js` security regression tests |

