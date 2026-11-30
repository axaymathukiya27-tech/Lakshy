import { z } from 'zod';
import { ACADEMIC_YEARS } from '../models/InterestRegistration.js';

const hasUnsafeChars = (val) => /[<>]/.test(val);

const safeText = (label, min, max) =>
  z
    .string({ required_error: `${label} is required`, invalid_type_error: `${label} must be text` })
    .trim()
    .min(min, `${label} must be at least ${min} characters`)
    .max(max, `${label} must be at most ${max} characters`)
    .refine((v) => !hasUnsafeChars(v), `${label} contains unsupported characters (< or >)`);

const normalizePhone = (raw) => {
  const cleaned = raw.replace(/[\s\-().]/g, '');
  if (cleaned.startsWith('+91') && cleaned.length === 13) return cleaned.slice(3);
  if (cleaned.startsWith('91') && cleaned.length === 12) return cleaned.slice(2);
  if (cleaned.startsWith('+')) return cleaned.slice(1);
  return cleaned;
};

export const interestSchema = z
  .object({
    fullName: safeText('Full name', 2, 100),
    email: z
      .string({ required_error: 'Email is required', invalid_type_error: 'Email must be text' })
      .trim()
      .toLowerCase()
      .max(160, 'Email must be at most 160 characters')
      .email('Please enter a valid email address'),
    phone: z
      .string({ required_error: 'Mobile number is required', invalid_type_error: 'Mobile number must be text' })
      .trim()
      .transform(normalizePhone)
      .refine((v) => /^\d{10,15}$/.test(v), 'Please enter a valid 10 to 15 digit mobile number'),
    institution: safeText('College or institution', 2, 160),
    branch: z
      .string({ invalid_type_error: 'Branch or course must be text' })
      .trim()
      .max(100, 'Branch or course must be at most 100 characters')
      .refine((v) => !hasUnsafeChars(v), 'Branch or course contains unsupported characters (< or >)')
      .optional()
      .default(''),
    academicYear: z
      .enum(['', ...ACADEMIC_YEARS], {
        errorMap: () => ({ message: 'Invalid academic year selection' }),
      })
      .optional()
      .default(''),
    consent: z
      .boolean({ required_error: 'Consent is required', invalid_type_error: 'Consent must be a boolean' })
      .refine((v) => v === true, 'Please agree to receive festival-related updates'),
    reality: z.enum(['above', 'below']).optional().default('above'),
  })
  .strict();
