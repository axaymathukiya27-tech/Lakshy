# Lakshya 2026 Backend API

Node.js / Express / MongoDB Atlas backend for the Lakshya 2026 participant registration portal.

## Quick Start

### 1. Install dependencies
```bash
cd lakshya-backend
npm install
```

### 2. Configure environment
```bash
cp .env.example .env
```
Fill in your `.env`:
| Variable | Description |
|---|---|
| `MONGODB_URI` | MongoDB Atlas connection string |
| `JWT_SECRET` | Min 32-char random secret |
| `RESEND_API_KEY` | Your Resend API key |
| `RESEND_FROM_EMAIL` | Verified sender email in Resend |
| `FRONTEND_URL` | Frontend URL (default: `http://localhost:5173`) |

### 3. Verify static config
```bash
npm run seed
```
This validates that all events are correctly loaded from `src/config/events.json`.

### 4. Start dev server
```bash
npm run dev
```
API available at `http://localhost:5000`

Health check: `GET http://localhost:5000/health`

---

## API Reference

### Auth
| Method | Path | Auth | Description |
|---|---|---|---|
| POST | `/api/auth/register` | ❌ | Register new user |
| POST | `/api/auth/login` | ❌ | Login, returns JWT |
| GET | `/api/auth/me` | ✅ | Current user |
| PUT | `/api/auth/update-profile` | ✅ | Update profile |

### Events (public)
| Method | Path | Description |
|---|---|---|
| GET | `/api/events` | All events |
| GET | `/api/events/:slug` | Single event |
| GET | `/api/events/:slug/fields` | Dynamic form fields |

### Registrations
| Method | Path | Description |
|---|---|---|
| POST | `/api/registrations/solo` | Solo registration |
| POST | `/api/registrations/team` | Create team + register leader |
| GET | `/api/registrations` | My registrations |

### Teams (OTP flow)
| Method | Path | Description |
|---|---|---|
| POST | `/api/teams/invite/initiate` | Send OTP to member email |
| POST | `/api/teams/invite/verify` | Verify OTP, add member |
| GET | `/api/teams/:teamId` | Team details |

### Tickets
| Method | Path | Description |
|---|---|---|
| GET | `/api/tickets` | My tickets (with QR) |
| GET | `/api/tickets/:ticketId` | Single ticket |

### OTP
| Method | Path | Description |
|---|---|---|
| POST | `/api/otp/resend` | Resend team invite OTP |

---

## Architecture

```
src/
  config/       logger.js, db.js, events.json, coreTeam.json
  models/       User, Registration, Team, TeamMember, Ticket, Payment, OtpVerification
  controllers/  auth, profile, events, registrations, teams, tickets, otp, coreMember
  routes/       auth, profile, events, registrations, teams, tickets, otp, coreMembers
  services/     eventConfig (JSON), coreTeam (JSON), emailService (Resend), qrService, ticketService
  middlewares/  auth, rateLimiter, validate, errorHandler
  validators/   auth.schema, registration.schema
  utils/        response, generateOTP, generateTicketId
  scripts/      seedEvents.js, seedCoreMembers.js
  app.js
  server.js
```

## Running with Frontend

1. Backend: `npm run dev` → port 5000
2. Frontend: `cd ../lakshya2 && npm run dev` → port 5173
3. Frontend reads `VITE_API_URL` from `.env.local` (already set to `http://localhost:5000/api`)
