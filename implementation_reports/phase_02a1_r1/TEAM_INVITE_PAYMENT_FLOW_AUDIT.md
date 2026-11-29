# Team-Invite Payment Flow Audit (R1-A)
- **Confirmed Bypass**: `POST /api/teams/invite/verify` (`teams.controller.js:103-179`) previously created `TeamMember` (`confirmed`), `Registration` (`confirmed`), and issued a ticket without checking `event.isPaid`, `team.status === 'confirmed'`, leader `confirmed` registration, or `leaderReg.memberCount`.
- **Remediation**: `verifyInvite` now enforces that for `event.isPaid`, `team.status === 'confirmed'`, a `confirmed` leader `Registration` exists, and `currentConfirmedCount < leaderReg.memberCount`, rejecting violations with HTTP `402` and zero DB/ticket writes.

