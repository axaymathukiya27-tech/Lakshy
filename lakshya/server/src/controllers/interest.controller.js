import { InterestRegistration } from '../models/InterestRegistration.js';
import { success, error } from '../utils/response.js';
import logger from '../config/logger.js';

export const registerInterest = async (req, res, next) => {
  try {
    const { fullName, email, phone, institution, branch, academicYear, consent, reality } = req.body;

    const doc = await InterestRegistration.create({
      fullName,
      email,
      phone,
      institution,
      branch,
      academicYear,
      consent,
      consentAt: new Date(),
      source: { reality },
    });

    return success(
      res,
      {
        id: doc._id,
        fullName: doc.fullName,
        email: doc.email,
        institution: doc.institution,
        branch: doc.branch,
        academicYear: doc.academicYear,
        consent: doc.consent,
        consentAt: doc.consentAt,
        createdAt: doc.createdAt,
      },
      'Thank you! Your interest in Lakshya 3.0 has been registered.',
      201
    );
  } catch (err) {
    if (err?.code === 11000) {
      return error(
        res,
        'This email is already registered for Lakshya 3.0 updates.',
        409,
        [{ field: 'email', message: 'Email is already registered', code: 'ALREADY_REGISTERED' }]
      );
    }
    logger.error('Interest registration failed', { error: err.message });
    return next(err);
  }
};
