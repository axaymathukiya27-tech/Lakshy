const analyticsService = require('../services/analyticsService');
const asyncHandler = require('../utils/asyncHandler');

exports.getDashboard = asyncHandler(async (req, res) => {
  const stats = await analyticsService.getDashboardStats(
    { ...req.query, editionId: req.editionContext?.editionId || undefined },
    req.user?.role
  );
  res.json({ success: true, data: stats });
});
exports.getEvents = asyncHandler(async (req, res) => {
  const metrics = await analyticsService.getEventMetrics({
    editionId: req.editionContext?.editionId || undefined,
  });
  res.json({ success: true, data: metrics });
});
