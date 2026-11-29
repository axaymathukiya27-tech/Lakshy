import QRCode from 'qrcode';
import logger from '../config/logger.js';

/**
 * Generate a QR code as a base64 PNG data URL.
 * The QR encodes a JSON payload containing the ticketId.
 */
export const generateQR = async (ticketId) => {
  const payload = JSON.stringify({ ticketId, issuer: 'Lakshya2026' });
  try {
    const dataUrl = await QRCode.toDataURL(payload, {
      errorCorrectionLevel: 'H',
      margin: 2,
      color: { dark: '#000000', light: '#FFFFFF' },
      width: 300,
    });
    return dataUrl;
  } catch (err) {
    logger.error(`QR generation failed for ${ticketId}: ${err.message}`);
    throw err;
  }
};
