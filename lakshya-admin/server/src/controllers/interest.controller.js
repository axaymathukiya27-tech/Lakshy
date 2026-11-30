const interestService = require('../services/interestService');
const asyncHandler = require('../utils/asyncHandler');

exports.list = asyncHandler(async (req, res) => {
  const result = await interestService.listInterests(req.query);
  res.json({ success: true, data: result });
});

exports.getOne = asyncHandler(async (req, res) => {
  const registration = await interestService.getInterestById(req.params.id);
  res.json({ success: true, data: registration });
});

exports.exportCsv = asyncHandler(async (req, res) => {
  await interestService.streamInterestsCsv(req.query, res);
});
