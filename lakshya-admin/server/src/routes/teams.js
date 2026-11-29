const express = require('express');
const router = express.Router();
const teamController = require('../controllers/teamController');
const protect = require('../middleware/auth');
const authorize = require('../middleware/authorize');
const readOnlyAdmin = require('../middleware/readOnlyAdmin');
const verifyAdminPassword = require('../middleware/verifyAdminPassword');
const { resolveEditionContext } = require('../middleware/editionContext');

router.get('/', protect, authorize('admin', 'coordinator'), resolveEditionContext, teamController.getAll);
router.get('/:id', protect, authorize('admin', 'coordinator'), resolveEditionContext, teamController.getOne);
router.delete('/:id/members/:userId', protect, authorize('admin'), resolveEditionContext, readOnlyAdmin, verifyAdminPassword, teamController.removeMember);
router.patch('/:id/cancel', protect, authorize('admin'), resolveEditionContext, readOnlyAdmin, verifyAdminPassword, teamController.cancelRegistration);

module.exports = router;
