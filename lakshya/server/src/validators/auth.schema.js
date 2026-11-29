import { z } from 'zod';

/** Strip non-digits (spaces, paste artifacts); accept numeric JSON bodies. */
const otpSixDigits = z.preprocess(
  (v) => String(v ?? '').replace(/\D/g, '').slice(0, 6),
  z.string().length(6, 'OTP must be exactly 6 digits')
);

export const registerSchema = z.object({
  name: z.string().min(1, 'Name is required').max(100).trim(),
  email: z.string().email('Invalid email address').toLowerCase().trim(),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .max(128, 'Password too long'),
  otp: otpSixDigits,
  // Profile fields strictly required
  phone: z.string().regex(/^\+?\d{10,15}$/, 'Phone must be a valid 10-15 digit number'),
  college: z.string().min(1, 'College name is required').max(200),
  branch: z.string().min(1, 'Branch name is required').max(100),
  year: z.enum(['1st Year', '2nd Year', '3rd Year', '4th Year', 'PG'], {
    errorMap: () => ({ message: 'Please select a valid academic year' }),
  }),
  gender: z.enum(['Male', 'Female', 'Other'], {
    errorMap: () => ({ message: 'Please select a valid gender' }),
  }),
});

export const sendOtpSchema = z.object({
  email: z.string().email('Invalid email address').toLowerCase().trim(),
  name: z.string().min(1, 'Name is required').max(100).trim(),
});

export const loginSchema = z.object({
  email: z.string().email().toLowerCase().trim(),
  password: z.string().min(1, 'Password is required'),
});

export const updateProfileSchema = z.object({
  name: z.string().min(1).max(100).trim().optional(),
  // Legacy fields remain optional for older accounts
  phone: z.string().regex(/^\+?\d{10,15}$/).optional().or(z.literal('')),
  college: z.string().max(200).optional().or(z.literal('')),
  branch: z.string().max(100).optional().or(z.literal('')),
  year: z.enum(['1st Year', '2nd Year', '3rd Year', '4th Year', 'PG']).optional().or(z.literal('')),
  gender: z.enum(['Male', 'Female', 'Other']).optional().or(z.literal('')),
});

export const changePasswordSchema = z.object({
  oldPassword: z.string().min(1, 'Old password is required'),
  newPassword: z.string().min(8, 'New password must be 8+ characters').max(128, 'Password too long'),
  confirmPassword: z.string(),
}).refine((data) => data.newPassword === data.confirmPassword, {
  message: "New passwords don't match",
  path: ["confirmPassword"],
});

export const forgotPasswordSchema = z.object({
  email: z.string().email('Invalid email address').toLowerCase().trim(),
});

export const verifyResetOtpSchema = z.object({
  email: z.string().email('Invalid email address').toLowerCase().trim(),
  otp: otpSixDigits,
});

export const resetPasswordSchema = z.object({
  email: z.string().email('Invalid email address').toLowerCase().trim(),
  otp: otpSixDigits,
  newPassword: z.string().min(8, 'Password must be at least 8 characters').max(128, 'Password too long'),
});
