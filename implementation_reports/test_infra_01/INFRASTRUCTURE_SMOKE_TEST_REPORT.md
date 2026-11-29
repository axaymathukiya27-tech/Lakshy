# Infrastructure Smoke Test Report (TEST-INFRA-01)
- **File**: `d:\Lakshya\lakshya\server\src\tests\infraSmokeAndR3.test.js`
- **Smoke Test**: Verified real MongoDB startup, Mongoose connection (`readyState === 1`), `User` creation, and unique `email` index enforcement.
- **Teardown**: Cleanly dropped DB, disconnected Mongoose, stopped `mongod`, and Jest terminated naturally without `--forceExit`.

