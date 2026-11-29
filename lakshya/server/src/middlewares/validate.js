import { error } from '../utils/response.js';

/**
 * Wraps a Zod schema and returns an Express middleware that validates
 * req.body against it. On failure, returns 400 with field-level errors.
 */
const validate = (schema) => (req, res, next) => {
  const result = schema.safeParse(req.body);
  if (!result.success) {
    const fieldErrors = result.error.errors.map((e) => ({
      field: e.path.join('.'),
      message: e.message,
    }));
    return error(res, 'Validation failed', 400, fieldErrors);
  }
  req.body = result.data; // use parsed + coerced data
  next();
};

export default validate;
