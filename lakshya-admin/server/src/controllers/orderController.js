const orderService = require('../services/orderService');
const asyncHandler = require('../utils/asyncHandler');
const { assertRecordInEdition } = require('../middleware/editionContext');

exports.getAll = asyncHandler(async (req, res) => {
  const result = await orderService.getOrders(
    { ...req.query, editionId: req.editionContext?.editionId || undefined },
    req.user
  );
  res.json({ success: true, ...result });
});

exports.getOne = asyncHandler(async (req, res) => {
  const order = await orderService.getOrderById(req.params.id);
  assertRecordInEdition(order, req);
  res.json({ success: true, data: order });
});

exports.retryFulfillment = asyncHandler(async (req, res) => {
  const existing = await orderService.getOrderById(req.params.id);
  assertRecordInEdition(existing, req);
  const order = await orderService.retryFulfillment(
    req.params.id,
    req.user.id,
    { ip: req.ip, userAgent: req.headers['user-agent'] },
    { editionId: req.editionContext?.editionId || null }
  );
  res.json({ success: true, data: order });
});

exports.forceFulfill = asyncHandler(async (req, res) => {
  const existing = await orderService.getOrderById(req.params.id);
  assertRecordInEdition(existing, req);
  const order = await orderService.forceFulfillOrder(
    req.params.id,
    req.user.id,
    { ip: req.ip, userAgent: req.headers['user-agent'] },
    { editionId: req.editionContext?.editionId || null }
  );
  res.json({ success: true, data: order });
});

exports.markRefunded = asyncHandler(async (req, res) => {
  const existing = await orderService.getOrderById(req.params.id);
  assertRecordInEdition(existing, req);
  const order = await orderService.markRefunded(
    req.params.id,
    req.user.id,
    { ip: req.ip, userAgent: req.headers['user-agent'] },
    { editionId: req.editionContext?.editionId || null }
  );
  res.json({ success: true, data: order });
});

exports.getReconciliation = asyncHandler(async (req, res) => {
  const report = await orderService.getReconciliationReport({
    ...req.query,
    editionId: req.editionContext?.editionId || undefined,
  });
  res.json({ success: true, data: report });
});
