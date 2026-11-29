const express = require('express');
const router = express.Router();
const commandCentreController = require('../controllers/commandCentreController');
const protect = require('../middleware/auth');
const authorize = require('../middleware/authorize');
const { resolveEditionContext } = require('../middleware/editionContext');

router.get(
  '/command-centre',
  protect,
  authorize('admin', 'superadmin'),
  resolveEditionContext,
  commandCentreController.getCommandCentre
);

module.exports = router;

