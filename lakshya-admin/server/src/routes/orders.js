const express = require('express');
const router = express.Router();
const orderController = require('../controllers/orderController');
const protect = require('../middleware/auth');
const authorize = require('../middleware/authorize');
const readOnlyAdmin = require('../middleware/readOnlyAdmin');
const verifyAdminPassword = require('../middleware/verifyAdminPassword');
const auditLog = require('../middleware/auditLog');
const { resolveEditionContext } = require('../middleware/editionContext');

router.get('/reconcile/report', protect, authorize('admin'), resolveEditionContext, orderController.getReconciliation);
router.get('/', protect, authorize('admin'), resolveEditionContext, orderController.getAll);
router.get('/:id', protect, authorize('admin'), resolveEditionContext, orderController.getOne);
router.post('/:id/retry-fulfillment', protect, authorize('admin'), resolveEditionContext, readOnlyAdmin, verifyAdminPassword, auditLog('RETRY_FULFILLMENT', 'Order'), orderController.retryFulfillment);
router.post('/:id/force-fulfill', protect, authorize('admin'), resolveEditionContext, readOnlyAdmin, verifyAdminPassword, auditLog('FORCE_FULFILL_ORDER', 'Order'), orderController.forceFulfill);
router.patch('/:id/refund', protect, authorize('admin'), resolveEditionContext, readOnlyAdmin, verifyAdminPassword, auditLog('MARK_REFUNDED', 'Order'), orderController.markRefunded);

module.exports = router;
