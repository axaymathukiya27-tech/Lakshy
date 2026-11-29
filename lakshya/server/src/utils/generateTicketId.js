import crypto from 'crypto';

/**
 * Generates a ticket ID in the format: LKSHYA-YYYYMMDD-XXXXXXXX
 */
export const generateTicketId = () => {
  const date = new Date();
  const dateStr = `${date.getFullYear()}${String(date.getMonth() + 1).padStart(2, '0')}${String(date.getDate()).padStart(2, '0')}`;
  const random = crypto.randomBytes(6).toString('hex').toUpperCase();
  return `LKSHYA-${dateStr}-${random}`;
};
