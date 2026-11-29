# Complete Regression Matrix (Phase 02B.4)

| Suite / Check | Scope | Result | Classification |
|---|---|---|---|
| `lakshya/server` `phase02b3Integrity.test.js` | R4-D1, R4-D3, R4-D4 | **3/3 passed** | Real MongoDB 9.0 |
| `lakshya/server` `infraSmokeAndR3.test.js` | Smoke, R3 concurrency, V03 stale-writer | **4/4 passed** | Real MongoDB 9.0 |
| `lakshya/server` `phase02a1Concurrency.test.js` | Atomic lock + rollback | **3/3 passed** | Mocked DB concurrency |
| `lakshya/server` `phase02a1Security.test.js` | ISS-001, ISS-003, ISS-011, R1-D, R1-E | **17/17 passed** | Real-module `supertest` |
| `lakshya/server` `pricingEngine.test.js` | Pricing & registration rules | **22/22 passed** | Legacy mock-copy |
| `lakshya-admin/server` `phase02a2AdminSecurity.test.js` | ISS-002, ISS-004, ISS-005, ISS-010, ISS-015 | **5/5 passed** | Real MongoDB 9.0 |
| `lakshya/client` & `lakshya-admin/client` | `vite build` | **Passed** | Production build |

