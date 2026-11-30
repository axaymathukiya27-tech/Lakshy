import 'dotenv/config';
import express from 'express';
import os from 'node:os';
// 
import helmet from 'helmet';
import cors from 'cors';
import { globalLimiter } from './middlewares/rateLimiter.js';
import errorHandler from './middlewares/errorHandler.js';

import authRoutes from './routes/auth.routes.js';
import profileRoutes from './routes/profile.routes.js';
import eventsRoutes from './routes/events.routes.js';
import registrationsRoutes from './routes/registrations.routes.js';
import teamsRoutes from './routes/teams.routes.js';
import ticketsRoutes from './routes/tickets.routes.js';
import otpRoutes from './routes/otp.routes.js';
import coreMembersRoutes from './routes/coreMembers.routes.js';
import checkoutRoutes from './routes/checkout.routes.js';
import paymentRoutes from './routes/payment.routes.js';
import razorpayWebhookRoutes from './routes/razorpayWebhook.routes.js';
import portalStatusRoutes from './routes/portalStatus.routes.js';
import alumniRoutes from './routes/alumni.routes.js';
import accommodationRoutes from './routes/accommodation.routes.js';
import adminRoutes from './routes/admin.routes.js';
import interestRoutes from './routes/interest.routes.js';

const app = express();

// Trust the first proxy (Railway)
app.set('trust proxy', 1);

// ── Security middleware ──────────────────────────────────────────
app.use(helmet());
app.use(
  cors({
    origin: (origin, callback) => {
      const allowedOrigins = (process.env.FRONTEND_URL || 'http://localhost:5173')
        .split(',')
        .map(o => o.trim().replace(/\/$/, ''));

      if (!origin || allowedOrigins.includes(origin.replace(/\/$/, ''))) {
        callback(null, true);
      } else {
        callback(null, false);
      }
    },
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With', 'Accept'],
    credentials: true,
    optionsSuccessStatus: 200,
  })
);

// ── Body parsers ──────────────────────────────────────────────────
// Priority order:
//  1. Raw buffer for Razorpay webhook (HMAC needs raw bytes)
//  2. urlencoded for HDFC CollectNow Hosted Checkout callback
//     (Razorpay POSTs application/x-www-form-urlencoded after hosted payment)
//  3. JSON for all other API routes

// Razorpay webhook: must use raw body for HMAC-SHA256 verification.
app.use(
  '/api/payment/razorpay/webhook',
  express.raw({ type: ['application/json', 'application/*+json'], limit: '10kb' })
);

// HDFC CollectNow Hosted Checkout callback: Razorpay sends urlencoded POST.
// Mount before the global JSON parser so this route gets the right content-type.
app.use(
  '/api/payment/razorpay/callback',
  express.urlencoded({ extended: false, limit: '10kb' })
);

app.use(express.json({ limit: '10kb' }));
app.use(express.urlencoded({ extended: false }));

// ── Global rate limiter ───────────────────────────────────────────
app.use(globalLimiter);

// ── Health check ──────────────────────────────────────────────────
app.get('/', (req, res) => {
  res.json({ 'status': 'ok', 'message': 'Lakshya 2026 API is running' });
});

app.get('/health', (req, res) => {
  res.json({ 'status': 'ok' });
});

if (process.env.NODE_ENV !== 'production') {
  app.get('/sysinfo', (req, res) => {
    res.json({
      platform: os.platform(),
      arch: os.arch(),
      release: os.release(),
      uptime: os.uptime(),
      totalMemory: os.totalmem(),
      freeMemory: os.freemem(),
    });
  });
}


// ── API Routes ────────────────────────────────────────────────────
app.use('/api/portal-status', portalStatusRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/profile', profileRoutes);
app.use('/api/events', eventsRoutes);
app.use('/api/registrations', registrationsRoutes);
app.use('/api/teams', teamsRoutes);
app.use('/api/tickets', ticketsRoutes);
app.use('/api/otp', otpRoutes);
app.use('/api/core-members', coreMembersRoutes);
app.use('/api/coreMembers', coreMembersRoutes);
app.use('/api/checkout', checkoutRoutes);
// Webhooks must be mounted before authenticated payment routes...
app.use('/api/payment', razorpayWebhookRoutes);
app.use('/api/payment', paymentRoutes);
app.use('/api/alumni', alumniRoutes);
app.use('/api/accommodation', accommodationRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/interest', interestRoutes);

// ── 404 Handler ───────────────────────────────────────────────────
app.use((req, res) => {
  res.status(404).json({ success: false, message: `Route ${req.originalUrl} not found` });
});

// ── Global error handler ──────────────────────────────────────────
app.use(errorHandler);

export default app;
