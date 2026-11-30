const mongoose = require('mongoose');
const InterestRegistration = require('../models/InterestRegistration');
const AppError = require('../middleware/AppError');

const escapeRegex = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const buildListFilter = (query = {}) => {
  const filter = {};
  if (query.search && String(query.search).trim()) {
    const rx = { $regex: escapeRegex(String(query.search).trim()), $options: 'i' };
    filter.$or = [{ fullName: rx }, { email: rx }, { phone: rx }, { institution: rx }];
  }
  if (query.institution && String(query.institution).trim()) {
    filter.institution = { $regex: escapeRegex(String(query.institution).trim()), $options: 'i' };
  }
  if (query.academicYear && String(query.academicYear).trim()) {
    filter.academicYear = String(query.academicYear).trim();
  }
  if (query.fromDate || query.toDate) {
    filter.createdAt = {};
    if (query.fromDate) filter.createdAt.$gte = new Date(query.fromDate);
    if (query.toDate) {
      const end = new Date(query.toDate);
      // Include the entire end day when a date-only string is passed
      if (String(query.toDate).length <= 10) end.setUTCHours(23, 59, 59, 999);
      filter.createdAt.$lte = end;
    }
  }
  return filter;
};

const buildSort = (query = {}) => {
  const allowed = ['createdAt', 'fullName', 'institution', 'academicYear'];
  const field = allowed.includes(query.sortBy) ? query.sortBy : 'createdAt';
  const dir = query.order === 'asc' ? 1 : -1;
  return { [field]: dir };
};

const listInterests = async (query = {}) => {
  const page = Math.max(1, Number(query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(query.limit) || 20));
  const filter = buildListFilter(query);
  const sort = buildSort(query);
  const skip = (page - 1) * limit;

  const [registrations, total] = await Promise.all([
    InterestRegistration.find(filter)
      .select('-__v')
      .sort(sort)
      .skip(skip)
      .limit(limit)
      .lean(),
    InterestRegistration.countDocuments(filter),
  ]);

  return {
    registrations,
    total,
    page,
    limit,
    pages: Math.ceil(total / limit) || 1,
  };
};

const getInterestById = async (id) => {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new AppError('Invalid registration ID', 400, 'INVALID_INTEREST_ID');
  }
  const doc = await InterestRegistration.findById(id).select('-__v').lean();
  if (!doc) throw new AppError('Interest registration not found', 404, 'INTEREST_NOT_FOUND');
  return doc;
};

/**
 * Neutralize spreadsheet formula injection (=, +, -, @, tab, CR) and quote per RFC 4180.
 */
const csvEscape = (val) => {
  if (val === null || val === undefined) return '';
  let s = String(val);
  if (/^[=+\-@\t\r]/.test(s)) {
    s = `'${s}`;
  }
  if (/[",\n\r]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
};

const CSV_HEADERS = [
  'fullName',
  'email',
  'phone',
  'institution',
  'branch',
  'academicYear',
  'consent',
  'consentAt',
  'reality',
  'createdAt',
];

const formatCsvRow = (r) =>
  [
    csvEscape(r.fullName),
    csvEscape(r.email),
    csvEscape(r.phone),
    csvEscape(r.institution),
    csvEscape(r.branch || ''),
    csvEscape(r.academicYear || ''),
    csvEscape(r.consent ? 'true' : 'false'),
    csvEscape(r.consentAt ? new Date(r.consentAt).toISOString() : ''),
    csvEscape(r.source?.reality || 'above'),
    csvEscape(r.createdAt ? new Date(r.createdAt).toISOString() : ''),
  ].join(',');

/**
 * Streams matching interest registrations directly to an Express response as UTF-8 CSV
 * using a Mongoose cursor so large datasets do not buffer into memory.
 */
const streamInterestsCsv = async (query, res) => {
  const filter = buildListFilter(query);
  const sort = buildSort(query);

  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="interest-registrations.csv"');
  res.write('\uFEFF' + CSV_HEADERS.join(',') + '\r\n');

  const cursor = InterestRegistration.find(filter)
    .select('fullName email phone institution branch academicYear consent consentAt source createdAt -_id')
    .sort(sort)
    .lean()
    .cursor();

  for await (const doc of cursor) {
    res.write(formatCsvRow(doc) + '\r\n');
  }
  res.end();
};

module.exports = {
  listInterests,
  getInterestById,
  streamInterestsCsv,
  csvEscape,
  formatCsvRow,
};
