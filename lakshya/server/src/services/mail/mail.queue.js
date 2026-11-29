import { Resend } from 'resend';
import logger from '../../config/logger.js';

let resend;
if (process.env.RESEND_API_KEY) {
  resend = new Resend(process.env.RESEND_API_KEY);
} else {
  logger.warn('RESEND_API_KEY is missing. Emails will not be sent.');
}

const queue = [];
let isProcessing = false;

// Configurable constants
const MAX_RETRIES = 3;
const DELAY_BETWEEN_EMAILS_MS = 250; 
const CONCURRENT_EMAILS = 5;

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const processQueue = async () => {
  if (isProcessing || queue.length === 0) return;
  isProcessing = true;

  while (queue.length > 0) {
    const batch = queue.splice(0, CONCURRENT_EMAILS); // Take up to limit
    const promises = batch.map(async (job) => {
      let attempt = 0;
      let success = false;
      
      while (attempt < MAX_RETRIES && !success) {
        try {
          if (!resend) throw new Error('Resend is not initialized.');
          
          const result = await resend.emails.send(job.payload);
          logger.info(`Email sent successfully to ${job.payload.to} [id=${result.data?.id}]`);
          success = true;
          if (job.onSuccess) job.onSuccess(result.data);
        } catch (error) {
          attempt++;
          logger.error(`Attempt ${attempt} failed to send email to ${job.payload.to}: ${error.message}`);
          if (attempt >= MAX_RETRIES) {
            logger.error(`Max retries reached for email to ${job.payload.to}.`);
            if (job.onFailure) job.onFailure(error);
          } else {
            // Exponential backoff
            await sleep(1000 * Math.pow(2, attempt));
          }
        }
      }
    });

    await Promise.all(promises);
    
    // Controlled delay between batches to avoid rate limits
    if (queue.length > 0) {
      await sleep(DELAY_BETWEEN_EMAILS_MS);
    }
  }

  isProcessing = false;
};

/**
 * Enqueue an email payload for background dispatch.
 * @param {Object} payload The Resend email payload.
 */
export const enqueueEmail = (payload, options = {}) => {
  queue.push({ payload, ...options });
  // Process queue non-blocking
  processQueue().catch((err) => {
    logger.error(`Queue processor error: ${err.message}`);
  });
};
