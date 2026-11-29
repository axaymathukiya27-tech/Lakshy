# Test Environment Setup (TEST-INFRA-01)
- **Helper**: `d:\Lakshya\lakshya\server\src\tests\helpers\isolatedMongo.js`
- **Mechanism**: Spawns local `C:\Program Files\MongoDB\Server\9.0\bin\mongod.exe` on a free ephemeral localhost port (`127.0.0.1:<port>`) with a temporary `dbPath` in `os.tmpdir()` and a unique database name (`lakshya_test_<hex>`).
- **Zero Dependency / Lockfile Impact**: Uses the pre-installed local `mongod.exe`, preserving `package.json` and `server/package-lock.json` untouched.
- **Run Command**: `NODE_OPTIONS="--experimental-vm-modules" npx jest --runInBand --detectOpenHandles`

