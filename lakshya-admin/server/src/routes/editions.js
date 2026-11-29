const express = require('express');
const router = express.Router();
const editionController = require('../controllers/editionController');
const protect = require('../middleware/auth');
const authorize = require('../middleware/authorize');

router.use(protect);

// Read endpoints (admin, superadmin, coordinator — coordinator scoped in service)
router.get('/', authorize('admin', 'coordinator'), editionController.listEditions);
router.get('/migration/discovery', authorize('superadmin'), editionController.discoverLegacy);
router.post('/migration/dry-run', authorize('superadmin'), editionController.dryRunMigration);

router.get('/:id', authorize('admin', 'coordinator'), editionController.getEditionDetail);
router.get('/:id/readiness', authorize('admin'), editionController.evaluateReadiness);

// Superadmin-only lifecycle, creation, configuration & cloning
router.post('/', authorize('superadmin'), editionController.createEdition);
router.patch('/:id', authorize('superadmin'), editionController.updateEdition);
router.post('/:id/lifecycle', authorize('superadmin'), editionController.transitionLifecycle);
router.post('/:id/clone/preview', authorize('superadmin'), editionController.previewClone);
router.post('/:id/clone', authorize('superadmin'), editionController.executeClone);

module.exports = router;

