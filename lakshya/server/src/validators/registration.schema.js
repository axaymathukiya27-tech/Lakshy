import { z } from 'zod';

export const soloRegistrationSchema = z.object({
  eventId: z.string().min(1, 'eventId is required'),
  registrationData: z.record(z.any()).optional().default({}),
});

export const teamRegistrationSchema = z.object({
  eventId: z.string().min(1, 'eventId is required'),
  teamName: z.string().min(2, 'Team name too short').max(80).trim(),
  registrationData: z.record(z.any()).optional().default({}),
});

export const inviteInitiateSchema = z.object({
  teamId: z.string().min(1, 'teamId is required'),
  memberEmail: z.string().email('Invalid email address').toLowerCase().trim(),
});

export const inviteVerifySchema = z.object({
  teamId: z.string().min(1, 'teamId is required'),
  memberEmail: z.string().email().toLowerCase().trim(),
  otp: z.string().length(6, 'OTP must be 6 digits').regex(/^\d+$/, 'OTP must be numeric'),
});

export const otpResendSchema = z.object({
  email: z.string().email().toLowerCase().trim(),
  teamId: z.string().min(1, 'teamId is required'),
});
