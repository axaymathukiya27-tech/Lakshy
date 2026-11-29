import express from 'express';
import * as adminController from '../controllers/admin.controller.js';
import authenticate, { requireAdmin } from '../middlewares/auth.js';

const router = express.Router();

/**
 * All routes here require Administrator privileges
 */
router.use(authenticate);
router.use(requireAdmin);

// Payment Auditing & Recovery
router.get('/payments/orphaned', adminController.getOrphanedPayments);
router.post('/payments/reconcile/:orderMongoId', adminController.manualReconcile);

export default router;
