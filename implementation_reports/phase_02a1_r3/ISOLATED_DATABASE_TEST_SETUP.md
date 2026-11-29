# Isolated Database Test Setup (Phase 02A.1-R3)
- `mongodb-memory-server` is not installed; `C:\Program Files\MongoDB\Server\9.0\bin\mongod.exe` and Docker Desktop are available on the host.
- The 42 Jest tests run in-memory with mocked Mongoose models (never touching production `mongodb://127.0.0.1:27017/lakshya`).

