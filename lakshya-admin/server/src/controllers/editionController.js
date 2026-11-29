const editionService = require('../services/editionService');
const editionReadinessService = require('../services/editionReadinessService');
const editionCloneService = require('../services/editionCloneService');
const editionMigrationService = require('../services/editionMigrationService');
const FestivalEdition = require('../models/FestivalEdition');
const AppError = require('../middleware/AppError');

exports.listEditions = async (req, res, next) => {
  try {
    const editions = await editionService.listEditions(req.user, req.query);
    res.json({ success: true, data: editions });
  } catch (err) {
    next(err);
  }
};

exports.getEditionDetail = async (req, res, next) => {
  try {
    const detail = await editionService.getEditionDetail(req.params.id, req.user);
    res.json({ success: true, data: detail });
  } catch (err) {
    next(err);
  }
};

exports.createEdition = async (req, res, next) => {
  try {
    const edition = await editionService.createEdition(req.body, req.user);
    res.status(201).json({ success: true, data: edition });
  } catch (err) {
    next(err);
  }
};

exports.updateEdition = async (req, res, next) => {
  try {
    const edition = await editionService.updateEdition(req.params.id, req.body, req.user);
    res.json({ success: true, data: edition });
  } catch (err) {
    next(err);
  }
};

exports.evaluateReadiness = async (req, res, next) => {
  try {
    const edition = await FestivalEdition.findById(req.params.id);
    if (!edition) return next(new AppError('Festival edition not found.', 404));
    const readiness = await editionReadinessService.evaluateEditionReadiness(edition);
    edition.readinessSnapshot = readiness;
    await edition.save();
    res.json({ success: true, data: readiness });
  } catch (err) {
    next(err);
  }
};

exports.transitionLifecycle = async (req, res, next) => {
  try {
    const { targetStatus, handoverPolicy } = req.body || {};
    const edition = await editionService.transitionEditionLifecycle(
      req.params.id,
      targetStatus,
      { handoverPolicy },
      req.user
    );
    res.json({ success: true, data: edition });
  } catch (err) {
    next(err);
  }
};

exports.previewClone = async (req, res, next) => {
  try {
    const plan = await editionCloneService.previewEditionClone(req.params.id, req.body);
    res.json({ success: true, data: plan });
  } catch (err) {
    next(err);
  }
};

exports.executeClone = async (req, res, next) => {
  try {
    const result = await editionCloneService.executeEditionClone(
      req.params.id,
      req.body,
      req.user
    );
    res.status(result.deduplicated ? 200 : 201).json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
};

exports.discoverLegacy = async (req, res, next) => {
  try {
    const data = await editionMigrationService.discoverLegacyData();
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
};

exports.dryRunMigration = async (req, res, next) => {
  try {
    const data = await editionMigrationService.runLegacyMigration({
      manifest: req.body?.manifest || {},
      mode: 'dry_run',
    });
    res.json({ success: true, data });
  } catch (err) {
    next(err);
  }
};

