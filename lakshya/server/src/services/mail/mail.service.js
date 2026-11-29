import { EMAIL_TYPES, SENDER_ADDRESSES, MAIL_REPLY_TO } from './mail.config.js';
import {
  getOTPTemplate,
  getRegistrationOTPTemplate,
  getRegistrationSuccessTemplate,
  getTicketAvailableTemplate,
  getUpdateTemplate,
  getAlumniConfirmationTemplate,
  getAdminNotificationTemplate,
  getPasswordResetOTPTemplate,
} from './mail.templates.js';
import { enqueueEmail } from './mail.queue.js';
import logger from '../../config/logger.js';

/**
 * Main function to dispatch an email.
 * @param {Object} params
 * @param {string} params.type One of EMAIL_TYPES
 * @param {string|string[]} params.to Recipient email(s)
 * @param {Object} params.context Data required by the template
 * @param {Array} [params.attachments] Optional attachments array
 */
export const sendMail = ({ type, to, context, attachments = [] }) => {
  try {
    let sender = SENDER_ADDRESSES.NOREPLY;
    let template;

    switch (type) {
      case EMAIL_TYPES.OTP:
        sender = SENDER_ADDRESSES.NOREPLY;
        template = getOTPTemplate(context);
        break;
      case EMAIL_TYPES.REGISTRATION_OTP:
        sender = SENDER_ADDRESSES.NOREPLY;
        template = getRegistrationOTPTemplate(context);
        break;
      case EMAIL_TYPES.REGISTRATION_SUCCESS:
        sender = SENDER_ADDRESSES.NOREPLY;
        template = getRegistrationSuccessTemplate(context);
        break;
      case EMAIL_TYPES.TICKET_AVAILABLE:
        sender = SENDER_ADDRESSES.TICKETS;
        template = getTicketAvailableTemplate(context);
        break;
      case EMAIL_TYPES.UPDATE:
        sender = SENDER_ADDRESSES.NOTIFY;
        template = getUpdateTemplate(context);
        break;
      case EMAIL_TYPES.ALUMNI_CONFIRMATION:
        sender = SENDER_ADDRESSES.NOTIFY;
        template = getAlumniConfirmationTemplate(context);
        break;
      case EMAIL_TYPES.ADMIN_NOTIFICATION:
        sender = SENDER_ADDRESSES.NOTIFY;
        template = getAdminNotificationTemplate(context);
        break;
      case EMAIL_TYPES.PASSWORD_RESET_OTP:
        sender = SENDER_ADDRESSES.NOREPLY;
        template = getPasswordResetOTPTemplate(context);
        break;
      default:
        throw new Error(`Invalid email type: ${type}`);
    }

    const payload = {
      from: sender,
      to: Array.isArray(to) ? to : [to],
      reply_to: MAIL_REPLY_TO,
      subject: template.subject,
      html: template.html,
      ...(attachments.length > 0 && { attachments }),
    };

    // Pushes into our non-blocking queue
    enqueueEmail(payload);
    logger.debug(`Queued ${type} email to ${payload.to}`);
  } catch (error) {
    logger.error(`Failed to dispatch email (type: ${type}): ${error.message}`);
  }
};
