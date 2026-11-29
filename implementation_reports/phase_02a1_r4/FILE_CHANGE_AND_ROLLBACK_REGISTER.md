# File Change and Rollback Register (Phase 02A.1-R4)
- **Modified**: `Team.js`, `teams.controller.js`, `infraSmokeAndR3.test.js`, `phase02a1Concurrency.test.js`.
- **Preserved**: All 4 pre-existing modified files (`client/package-lock.json`, `server/package-lock.json`, `Ticket.js`, `ticketService.js`) match their exact baseline SHA-256 hashes.
- **Rollback**: `git checkout -- server/src/models/Team.js server/src/controllers/teams.controller.js server/src/tests/`.

