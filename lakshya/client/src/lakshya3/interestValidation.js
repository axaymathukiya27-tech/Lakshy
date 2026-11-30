export const ACADEMIC_YEARS = ['1st Year', '2nd Year', '3rd Year', '4th Year', 'Postgraduate', 'Other'];

const normalizePhone = (raw) => {
  const cleaned = String(raw || '').replace(/[\s\-().]/g, '');
  if (cleaned.startsWith('+91') && cleaned.length === 13) return cleaned.slice(3);
  if (cleaned.startsWith('91') && cleaned.length === 12) return cleaned.slice(2);
  if (cleaned.startsWith('+')) return cleaned.slice(1);
  return cleaned;
};

export function validateInterestForm(values) {
  const errs = {};
  const fullName = String(values.fullName || '').trim();
  const email = String(values.email || '').trim().toLowerCase();
  const phone = normalizePhone(values.phone);
  const institution = String(values.institution || '').trim();
  const branch = String(values.branch || '').trim();

  if (fullName.length < 2 || fullName.length > 100 || /[<>]/.test(fullName)) {
    errs.fullName = 'Please enter your full name (2–100 characters).';
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 160) {
    errs.email = 'Please enter a valid email address.';
  }
  if (!/^\d{10,15}$/.test(phone)) {
    errs.phone = 'Please enter a valid 10 to 15 digit mobile number.';
  }
  if (institution.length < 2 || institution.length > 160 || /[<>]/.test(institution)) {
    errs.institution = 'Please enter your college or institution (2–160 characters).';
  }
  if (branch.length > 100 || /[<>]/.test(branch)) {
    errs.branch = 'Branch or course must be at most 100 characters without < or >.';
  }
  if (!values.consent) {
    errs.consent = 'Please agree to receive festival-related updates.';
  }
  return errs;
}
