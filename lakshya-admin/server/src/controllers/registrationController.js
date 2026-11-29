const registrationService = require('../services/registrationService');
const asyncHandler = require('../utils/asyncHandler');
const { assertRecordInEdition } = require('../middleware/editionContext');

exports.getAll = asyncHandler(async (req, res) => {
  const result = await registrationService.getRegistrations(
    { ...req.query, editionId: req.editionContext?.editionId || undefined },
    req.user
  );
  res.json({ success: true, ...result });
});

exports.getOne = asyncHandler(async (req, res) => {
  const reg = await registrationService.getRegistrationById(req.params.id);
  assertRecordInEdition(reg, req);
  res.json({ success: true, data: reg });
});

exports.register = asyncHandler(async (req, res) => {
  const { editionId: _ignored, ...safeBody } = req.body || {};
  if (req.editionContext?.editionId && safeBody.eventId) {
    const Event = require('../models/Event');
    const ev = await Event.findById(safeBody.eventId).select('editionId').lean();
    if (ev) assertRecordInEdition(ev, req);
  }
  const reg = await registrationService.register({
    userId: req.user.id,
    ...safeBody,
    ...(req.editionContext?.editionId ? { editionId: req.editionContext.editionId } : {}),
  });
  res.status(201).json({ success: true, data: reg });
});

exports.cancel = asyncHandler(async (req, res) => {
  const existing = await registrationService.getRegistrationById(req.params.id);
  assertRecordInEdition(existing, req);
  const reg = await registrationService.cancelRegistration(
    req.params.id,
    req.user.id,
    { ip: req.ip, userAgent: req.headers['user-agent'] },
    { editionId: req.editionContext?.editionId || null }
  );
  res.json({ success: true, data: reg });
});

exports.delete = asyncHandler(async (req, res) => {
  const existing = await registrationService.getRegistrationById(req.params.id);
  assertRecordInEdition(existing, req);
  const result = await registrationService.deleteRegistration(
    req.params.id,
    req.user.id,
    { ip: req.ip, userAgent: req.headers['user-agent'] },
    { editionId: req.editionContext?.editionId || null }
  );
  res.json({ success: true, ...result });
});

exports.resendEmail = asyncHandler(async (req, res) => {
  const existing = await registrationService.getRegistrationById(req.params.id);
  assertRecordInEdition(existing, req);
  const result = await registrationService.resendTicketEmail(
    req.params.id,
    req.user.id,
    { ip: req.ip, userAgent: req.headers['user-agent'] },
    { editionId: req.editionContext?.editionId || null }
  );
  res.json({ success: true, ...result });
});

exports.markAttendance = asyncHandler(async (req, res) => {
  const existing = await registrationService.getRegistrationById(req.params.id);
  assertRecordInEdition(existing, req);
  const reg = await registrationService.markAttendance(
    req.params.id,
    req.user.id,
    { ip: req.ip, userAgent: req.headers['user-agent'] },
    { editionId: req.editionContext?.editionId || null }
  );
  res.json({ success: true, data: reg });
});
