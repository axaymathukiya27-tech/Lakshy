import express from 'express';
const router = express.Router();

import { validateCart, preparePayment } from '../controllers/checkout.controller.js';
import authenticate from '../middlewares/auth.js';
import { requireRegistrationOpen } from '../middlewares/registrationGate.js';

router.use(authenticate);

router.post('/validate-cart', requireRegistrationOpen, validateCart);
router.post('/prepare-payment', requireRegistrationOpen, preparePayment);
    
export default router;
