# R3 Real Database Verification (TEST-INFRA-01)
- **Paid Concurrency Test**: Two concurrent `POST /api/teams/invite/verify` requests competing for 1 remaining paid slot against real MongoDB 9.0 -> 1 succeeded (`200`), 1 rejected (`402`/`409`), `TeamMember` count = `2`, `Ticket` count = `1`, `Team.inviteFence >= 1`, `Team.inviteLock` unset.
- **Free Team Invite Test**: Free-event `verifyInvite` succeeded (`200`) and persisted `TeamMember`, `Registration`, and `Ticket`.

