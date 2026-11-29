const express = require('express');
const router = express.Router();
const analyticsController = require('../controllers/analyticsController');
const protect = require('../middleware/auth');
const authorize = require('../middleware/authorize');
const { resolveEditionContext } = require('../middleware/editionContext');

router.get('/dashboard', protect, authorize('admin'), resolveEditionContext, analyticsController.getDashboard);
router.get('/events', protect, authorize('admin'), resolveEditionContext, analyticsController.getEvents);

module.exports = router;
