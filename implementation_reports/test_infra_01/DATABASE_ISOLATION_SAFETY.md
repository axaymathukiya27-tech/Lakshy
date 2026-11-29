# Database Isolation Safety (TEST-INFRA-01)
- `assertSafeTestUri(uri)` rejects any URI not starting with `mongodb://127.0.0.1:` or `mongodb://localhost:`.
- Production `.env` (`27017/lakshya`) is never touched.
- `stop()` drops the ephemeral test database, disconnects Mongoose, terminates `mongod`, and removes the temp `dbPath`.
- `RESEND_API_KEY` is cleared and `mail.service.js` is mocked so no real emails or OTPs are sent.

