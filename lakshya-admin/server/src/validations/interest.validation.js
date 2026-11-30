const Joi = require('joi');
const { ACADEMIC_YEARS } = require('../models/InterestRegistration');

const listQuerySchema = Joi.object({
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(20),
  search: Joi.string().trim().max(120).allow('').default(''),
  institution: Joi.string().trim().max(160).allow('').default(''),
  academicYear: Joi.string().valid('', ...ACADEMIC_YEARS).default(''),
  fromDate: Joi.date().iso().allow('').optional(),
  toDate: Joi.date().iso().allow('').optional(),
  sortBy: Joi.string().valid('createdAt', 'fullName', 'institution', 'academicYear').default('createdAt'),
  order: Joi.string().valid('asc', 'desc').default('desc'),
});

module.exports = { listQuerySchema };
