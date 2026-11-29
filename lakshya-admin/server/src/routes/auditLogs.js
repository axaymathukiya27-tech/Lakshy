const express = require('express');
const router = express.Router();
const AuditLog = require('../models/AuditLog');
const PaymentAuditLog = require('../models/PaymentAuditLog');
const protect = require('../middleware/auth');
const authorize = require('../middleware/authorize');
const asyncHandler = require('../utils/asyncHandler');

function escapeRegex(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

router.get('/', protect, authorize('superadmin'), asyncHandler(async (req, res) => {
  const { page = 1, limit = 20, action, search, source = 'admin', entityType } = req.query;
  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(100, Math.max(1, Number(limit) || 20));
  const skip = (pageNum - 1) * limitNum;

  if (source === 'payments') {
    const filter = {};
    if (action) filter.status = String(action).toUpperCase();
    if (search) {
      const rx = new RegExp(escapeRegex(search), 'i');
      filter.$or = [
        { log_id: rx },
        { order_id: rx },
        { payment_id: rx },
        { status: rx },
      ];
    }

    const [logs, total] = await Promise.all([
      PaymentAuditLog.find(filter)
        .select('log_id order_id payment_id status createdAt updatedAt')
        .skip(skip)
        .limit(limitNum)
        .sort({ createdAt: -1 }),
      PaymentAuditLog.countDocuments(filter),
    ]);

    return res.json({
      success: true,
      source: 'payments',
      data: logs,
      total,
      page: pageNum,
      pages: Math.ceil(total / limitNum),
    });
  }

  // Default: Administrative AuditLog collection
  const filter = {};
  if (action) filter.action = String(action).toUpperCase();
  if (entityType) filter.entityType = String(entityType);
  if (search) {
    const rx = new RegExp(escapeRegex(search), 'i');
    filter.$or = [
      { action: rx },
      { entityType: rx },
      { targetModel: rx },
      { details: rx },
      { ipAddress: rx },
    ];
  }

  const [logs, total] = await Promise.all([
    AuditLog.find(filter)
      .populate('adminId', 'name email role')
      .select('adminId action targetId targetModel entityType details ipAddress createdAt')
      .skip(skip)
      .limit(limitNum)
      .sort({ createdAt: -1 }),
    AuditLog.countDocuments(filter),
  ]);

  return res.json({
    success: true,
    source: 'admin',
    data: logs,
    total,
    page: pageNum,
    pages: Math.ceil(total / limitNum),
  });
}));

// Preserved dedicated payment webhook audit endpoint
router.get('/payments', protect, authorize('superadmin'), asyncHandler(async (req, res) => {
  const { page = 1, limit = 30, action, search } = req.query;
  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(100, Math.max(1, Number(limit) || 30));
  const skip = (pageNum - 1) * limitNum;

  const filter = {};
  if (action) filter.status = String(action).toUpperCase();
  if (search) {
    const rx = new RegExp(escapeRegex(search), 'i');
    filter.$or = [
      { log_id: rx },
      { order_id: rx },
      { payment_id: rx },
      { status: rx },
    ];
  }

  const [logs, total] = await Promise.all([
    PaymentAuditLog.find(filter)
      .select('log_id order_id payment_id status createdAt updatedAt')
      .skip(skip)
      .limit(limitNum)
      .sort({ createdAt: -1 }),
    PaymentAuditLog.countDocuments(filter),
  ]);

  res.json({
    success: true,
    source: 'payments',
    data: logs,
    total,
    page: pageNum,
    pages: Math.ceil(total / limitNum),
  });
}));

// Get distinct action types for filter dropdown
router.get('/actions', protect, authorize('superadmin'), asyncHandler(async (req, res) => {
  const { source = 'admin' } = req.query;
  const actions = source === 'payments'
    ? await PaymentAuditLog.distinct('status')
    : await AuditLog.distinct('action');
  res.json({ success: true, data: actions.filter(Boolean).sort() });
}));

module.exports = router;
