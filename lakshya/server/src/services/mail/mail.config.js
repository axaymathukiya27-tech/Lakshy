export const MAIL_REPLY_TO = process.env.MAIL_REPLY_TO || 'contact@lakshyaldce.in';

export const SENDER_ADDRESSES = {
  NOREPLY: process.env.MAIL_FROM_NOREPLY || 'Lakshya <noreply@mail.lakshyaldce.in>',
  TICKETS: process.env.MAIL_FROM_TICKETS || 'Lakshya Tickets <tickets@mail.lakshyaldce.in>',
  NOTIFY: process.env.MAIL_FROM_NOTIFY || 'Lakshya Updates <notify@mail.lakshyaldce.in>',
};

export const EMAIL_TYPES = {
  OTP: 'OTP',
  REGISTRATION_OTP: 'REGISTRATION_OTP',
  REGISTRATION_SUCCESS: 'REGISTRATION_SUCCESS',
  TICKET_AVAILABLE: 'TICKET_AVAILABLE',
  UPDATE: 'UPDATE',
  ALUMNI_CONFIRMATION: 'ALUMNI_CONFIRMATION',
  ADMIN_NOTIFICATION: 'ADMIN_NOTIFICATION',
  PASSWORD_RESET_OTP: 'PASSWORD_RESET_OTP',
};
