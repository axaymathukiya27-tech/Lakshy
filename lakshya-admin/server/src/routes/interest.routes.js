const express = require('express');
const rateLimit = require('express-rate-limit');
const protect = require('../middleware/auth');
const authorize = require('../middleware/authorize');
const validate = require('../middleware/validate');
const interestController = require('../controllers/interest.controller');
const { listQuerySchema } = require('../validations/interest.validation');

const router = express.Router();

const exportLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 10,
  message: { success: false, message: 'Too many export requests. Please try again later.', errorCode: 'RATE_LIMIT_EXCEEDED' },
});

router.use(protect, authorize('admin'));

router.get('/export', exportLimiter, validate(listQuerySchema, 'query'), interestController.exportCsv);
router.get('/', validate(listQuerySchema, 'query'), interestController.list);
router.get('/:id', interestController.getOne);

module.exports = router;
