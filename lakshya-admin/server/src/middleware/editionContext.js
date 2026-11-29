const mongoose = require('mongoose');
const FestivalEdition = require('../models/FestivalEdition');
const Event = require('../models/Event');
const User = require('../models/User');
const { verifyAccessToken } = require('../utils/jwt');
const AppError = require('./AppError');
const editionConfig = require('../config/editionConfig');

async function assertCoordinatorEditionAccess(user, edition) {
  if (!user || user.role !== 'coordinator' || !edition) return;
  const assigned = Array.isArray(user.assignedEvents) ? user.assignedEvents : [];
  const hasMatch =
    assigned.length > 0 &&
    (await Event.exists({
      _id: { $in: assigned },
      editionId: edition._id,
    }));
  if (!hasMatch) {
    throw new AppError(
      'You do not have permission to access this festival edition.',
      403
    );
  }
}

async function resolveEditionContext(req, res, next) {
  try {
    if (!req.user && req.headers.authorization?.startsWith('Bearer ')) {
      const token = req.headers.authorization.split(' ')[1];
      let decoded;
      try {
        decoded = verifyAccessToken(token);
      } catch {
        return next(new AppError('Invalid or expired token', 401));
      }
      const user = await User.findById(decoded.id).select('-passwordHash').lean();
      if (!user || !user.isActive) {
        return next(new AppError('User not found or account deactivated', 401));
      }
      req.user = {
        id: String(user._id),
        _id: user._id,
        role: user.role,
        assignedEvents: user.assignedEvents || [],
      };
    }

    const headerId = req.headers['x-edition-id']
      ? String(req.headers['x-edition-id']).trim()
      : '';
    const queryId = req.query.editionId ? String(req.query.editionId).trim() : '';

    if (headerId && queryId && headerId !== queryId) {
      return next(
        new AppError('Conflicting edition identifiers supplied in header and query.', 400)
      );
    }

    const requestedId = headerId || queryId;
    let edition = null;

    if (requestedId) {
      if (!mongoose.Types.ObjectId.isValid(requestedId)) {
        return next(new AppError('Invalid edition identifier.', 400));
      }
      edition = await FestivalEdition.findById(requestedId).lean();
      if (!edition) {
        return next(new AppError('Festival edition not found.', 404));
      }
    } else if (editionConfig.isEditionIsolationEnabled()) {
      edition = await FestivalEdition.findOne({ isActiveOperational: true }).lean();
    }

    // Enforce coordinator assignment validation on ALL resolved edition paths (explicit + fallback)
    if (edition && req.user?.role === 'coordinator') {
      await assertCoordinatorEditionAccess(req.user, edition);
    }

    req.editionContext = {
      requestedId: requestedId || null,
      editionId: edition ? edition._id : null,
      edition,
      compatibilityMode: !edition && !editionConfig.isEditionIsolationEnabled(),
      isReadOnlyHistorical: Boolean(
        edition && editionConfig.lifecycleReadOnlyStatuses.has(edition.status)
      ),
    };

    next();
  } catch (err) {
    next(err);
  }
}

function getEditionFilter(req) {
  if (req?.editionContext?.editionId) {
    return { editionId: req.editionContext.editionId };
  }
  return {};
}

function assertRecordInEdition(record, req) {
  const activeEditionId = req?.editionContext?.editionId;
  if (!activeEditionId || !record) return;
  if (!record.editionId || String(record.editionId) !== String(activeEditionId)) {
    throw new AppError('Record not found in the selected festival edition.', 404);
  }
}

module.exports = {
  resolveEditionContext,
  getEditionFilter,
  assertRecordInEdition,
  assertCoordinatorEditionAccess,
};
