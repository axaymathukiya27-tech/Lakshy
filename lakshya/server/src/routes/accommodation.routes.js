import express from 'express';
const router = express.Router();
import { getAccommodations } from '../controllers/accommodation.controller.js';

// Public route
router.get('/', getAccommodations);

export default router;
