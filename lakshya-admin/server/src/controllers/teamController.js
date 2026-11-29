const teamService = require('../services/teamService');
const asyncHandler = require('../utils/asyncHandler');
const { assertRecordInEdition } = require('../middleware/editionContext');

exports.getAll = asyncHandler(async (req, res) => {
  const result = await teamService.getTeams({
    ...req.query,
    editionId: req.editionContext?.editionId || undefined,
  });
  res.json({ success: true, data: result });
});

exports.getOne = asyncHandler(async (req, res) => {
  const team = await teamService.getTeamById(req.params.id);
  assertRecordInEdition(team, req);
  res.json({ success: true, data: team });
});

exports.removeMember = asyncHandler(async (req, res) => {
  const existing = await teamService.getTeamById(req.params.id);
  assertRecordInEdition(existing, req);
  const result = await teamService.removeMember(
    req.params.id,
    req.params.userId,
    req.user.id,
    { ip: req.ip, userAgent: req.headers['user-agent'] },
    { editionId: req.editionContext?.editionId || null }
  );
  res.json({ success: true, ...result });
});

exports.cancelRegistration = asyncHandler(async (req, res) => {
  const existing = await teamService.getTeamById(req.params.id);
  assertRecordInEdition(existing, req);
  const team = await teamService.cancelTeamRegistration(
    req.params.id,
    req.user.id,
    { ip: req.ip, userAgent: req.headers['user-agent'] },
    { editionId: req.editionContext?.editionId || null }
  );
  res.json({ success: true, data: team });
});
