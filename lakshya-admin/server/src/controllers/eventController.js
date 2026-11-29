const eventService = require('../services/eventService');
const asyncHandler = require('../utils/asyncHandler');
const { assertRecordInEdition } = require('../middleware/editionContext');

exports.getAll = asyncHandler(async (req, res) => {
  const result = await eventService.getAllEvents({
    ...req.query,
    editionId: req.editionContext?.editionId || undefined,
  });
  res.json({ success: true, ...result });
});

exports.getOne = asyncHandler(async (req, res) => {
  const event = await eventService.getEventById(req.params.id);
  assertRecordInEdition(event, req);
  res.json({ success: true, data: event });
});

exports.create = asyncHandler(async (req, res) => {
  const { editionId: _ignored, ...safeBody } = req.body || {};
  const payload = req.editionContext?.editionId
    ? { ...safeBody, editionId: req.editionContext.editionId }
    : safeBody;
  const event = await eventService.createEvent(payload);
  res.status(201).json({ success: true, data: event });
});

exports.update = asyncHandler(async (req, res) => {
  const existing = await eventService.getEventById(req.params.id);
  assertRecordInEdition(existing, req);
  const { editionId: _ignored, ...safeBody } = req.body || {};
  const event = await eventService.updateEvent(req.params.id, safeBody);
  res.json({ success: true, data: event });
});

exports.remove = asyncHandler(async (req, res) => {
  const existing = await eventService.getEventById(req.params.id);
  assertRecordInEdition(existing, req);
  await eventService.deleteEvent(req.params.id);
  res.json({ success: true, message: 'Event deleted' });
});

exports.toggleRegistration = asyncHandler(async (req, res) => {
  const existing = await eventService.getEventById(req.params.id);
  assertRecordInEdition(existing, req);
  const { isOpen } = req.body;
  const event = await eventService.toggleRegistration(req.params.id, isOpen);
  res.json({ success: true, data: event });
});
