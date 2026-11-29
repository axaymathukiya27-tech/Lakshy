import express from 'express';
const router = express.Router();
import { getAllEvents, getEventBySlug, getEventFields, getEventSpots } from '../controllers/events.controller.js';

// Public routes — no auth required
router.get('/', getAllEvents);
router.get('/:slug', getEventBySlug);
router.get('/:slug/fields', getEventFields);
router.get('/:slug/spots', getEventSpots);

export default router;
