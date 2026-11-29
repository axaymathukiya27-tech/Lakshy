# Phase 05C-C2 — Edition Creation & Mutation Integrity Report (`F-05C-FINAL-02`)

Every registration, order, and team mutation service now enforces `editionId` **inside the actual MongoDB query / update / delete condition** (`findOneAndUpdate`, `findOneAndDelete`, `findOne`, `updateMany`) rather than relying solely on controller pre-checks:

| Service & Method | Database Condition Hardening |
| :--- | :--- |
| `registrationService.register` | Validates `event.editionId === editionId`; persists `editionId` on `Team`, `Registration`, `Ticket`, `Payment` |
| `registrationService.cancelRegistration` | `Registration.findOneAndUpdate({ _id: regId, ...editionScope, status: { $ne: 'cancelled' } }, ...)` + scoped `Ticket.updateMany` |
| `registrationService.deleteRegistration` | `Registration.findOneAndDelete({ _id: regId, ...editionScope })` + scoped `Ticket` / `Team` cleanup |
| `registrationService.resendTicketEmail` | `Registration.findOne({ _id: regId, ...editionScope })` + scoped `Ticket.findOne` before audit/side effects |
| `registrationService.markAttendance` | `Registration.findOneAndUpdate({ _id: regId, ...editionScope }, ...)` + scoped `Ticket.findOneAndUpdate` |
| `orderService.retryFulfillment` | `Order.findOneAndUpdate({ _id: orderId, ...editionScope, status: { $in: [...] } }, ...)` |
| `orderService.markRefunded` | `Order.findOneAndUpdate({ _id: orderId, ...editionScope, status: { $in: ['success', 'failed'] } }, ...)` |
| `orderService.forceFulfillOrder` | Atomic lock `Order.findOneAndUpdate({ _id: orderId, ...editionScope, status: { $nin: ['success', 'refunded'] } }, ...)` |
| `teamService.removeMember` | `Team.findOne({ _id: teamId, ...editionScope })` + `TeamMember.deleteOne({ teamId: team._id, userId })` |
| `teamService.cancelTeamRegistration` | `Team.findOneAndUpdate({ _id: teamId, ...editionScope }, ...)` + scoped `Registration.updateMany` & `Ticket.updateMany` |

