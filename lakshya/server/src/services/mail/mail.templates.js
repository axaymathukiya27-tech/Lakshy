/**
 * Base layout wraps the content in a consistent styling.
 */
const baseLayout = (content) => `
  <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; background: #0a0a0a; color: #e0e0e0; padding: 40px 24px; border-radius: 8px;">
    <h1 style="color: #C9933A; font-size: 28px; margin-bottom: 4px;">LAKSHYA 2026</h1>
    <p style="color: #888; font-size: 12px; margin-top: 0;">National Technical Festival — L.D. College of Engineering</p>
    <hr style="border-color: #333; margin: 24px 0;" />
    ${content}
    <hr style="border-color: #333; margin: 24px 0;" />
    <p style="color: #555; font-size: 12px; margin-top: 10px; text-align: center;">If you did not expect this email, please ignore it.</p>
  </div>
`;

export const getRegistrationOTPTemplate = ({ otp, toName }) => {
  const content = `
    <h2 style="color: #fff;">Verify Your Account</h2>
    <p>Hi <strong>${toName || 'User'}</strong>,</p>
    <p>Thank you for choosing <strong style="color: #C9933A;">Lakshya 2026</strong>. Use the following code to verify your email and complete your registration:</p>
    <div style="background: #1a1a1a; border: 2px solid #C9933A; border-radius: 8px; padding: 20px 10px; text-align: center; margin: 24px 0;">
      <span style="font-size: 32px; font-weight: bold; color: #C9933A; letter-spacing: 6px; white-space: nowrap; display: inline-block; max-width: 100%;">${otp}</span>
    </div>
    <p style="color: #888; font-size: 13px;">This OTP will expire in <strong>${process.env.OTP_EXPIRES_MINUTES || 10} minutes</strong>. For your security, do not share this code with anyone.</p>
  `;
  return {
    subject: `[Lakshya 2026] Registration OTP – ${otp}`,
    html: baseLayout(content),
  };
};

export const getOTPTemplate = ({ toName, teamName, eventName, otp }) => {
  const content = `
    <h2 style="color: #fff;">Team Verify OTP</h2>
    <p>Hi <strong>${toName}</strong>,</p>
    <p>You have been invited to join ${teamName ? `the team <strong style="color: #C9933A;">${teamName}</strong>` : 'a team'} for the event <strong>${eventName}</strong>.</p>
    <p>Your one-time verification code is:</p>
    <div style="background: #1a1a1a; border: 2px solid #C9933A; border-radius: 8px; padding: 20px 10px; text-align: center; margin: 24px 0;">
      <span style="font-size: 32px; font-weight: bold; color: #C9933A; letter-spacing: 6px; white-space: nowrap; display: inline-block; max-width: 100%;">${otp}</span>
    </div>
    <p style="color: #888; font-size: 13px;">This OTP expires in <strong>${process.env.OTP_EXPIRES_MINUTES || 10} minutes</strong>. Share it with your team leader.</p>
  `;
  return {
    subject: `[Lakshya 2026] Team Invite OTP – ${eventName}`,
    html: baseLayout(content),
  };
};

export const getRegistrationSuccessTemplate = ({ toName, eventName }) => {
  const content = `
    <h2 style="color: #4ade80;">✓ Registration Confirmed!</h2>
    <p>Hi <strong>${toName}</strong>,</p>
    <p>Your registration for <strong style="color: #C9933A;">${eventName}</strong> has been confirmed successfully.</p>
    <p>We are excited to have you on board!</p>
  `;
  return {
    subject: `[Lakshya 2026] Registration Confirmed – ${eventName}`,
    html: baseLayout(content),
  };
};

export const getTicketAvailableTemplate = ({ toName, eventName, ticketId }) => {
  const content = `
    <h2 style="color: #4ade80;">✓ Registration Confirmed & Ticket Issued!</h2>
    <p>Hi <strong>${toName}</strong>,</p>
    <p>We are excited to have you on board! Your registration for <strong style="color: #C9933A;">${eventName}</strong> has been confirmed successfully.</p>
    <p>Your official event ticket is now available and attached to your account.</p>
    <p>Ticket ID: <strong style="background: #1a1a1a; padding: 4px 10px; border-radius: 4px; color: #C9933A;">${ticketId}</strong></p>
    <p style="margin-top: 20px;">You can view and download your QR code ticket anytime from your profile dashboard on the website.</p>
    <p style="color: #888; font-size: 13px;">(Note: Tickets are not attached to emails for security. Please download them from the portal.)</p>
  `;
  return {
    subject: `[Lakshya 2026] Registration Confirmed & Ticket Available – ${eventName}`,
    html: baseLayout(content),
  };
};

export const getUpdateTemplate = ({ toName, subject, message }) => {
  const content = `
    <h2 style="color: #fff;">Event Update</h2>
    <p>Hi <strong>${toName}</strong>,</p>
    <p>${message}</p>
  `;
  return {
    subject: `[Lakshya 2026] ${subject}`,
    html: baseLayout(content),
  };
};

export const getAlumniConfirmationTemplate = ({ toName, rolesArray, documentLinks = [] }) => {
  const content = `
    <h2 style="color: #C9933A;">Registration Confirmation</h2>
    <p>Hi <strong>${toName}</strong>,</p>
    <p>Thank you for registering to be a part of Lakshya 2026 as an esteemed Alumni.</p>
    <p>We are thrilled to welcome you back to the campus. You have expressed interest in the following roles: <strong>${rolesArray.join(', ')}</strong>.</p>
    <p>Please find the relevant information documents below:</p>
    <div style="margin: 20px 0;">
      ${documentLinks.map(doc => `
        <div style="margin-bottom: 12px;">
          <a href="${doc.url}" style="background: #1a1a1a; border: 1px solid #C9933A; color: #C9933A; text-decoration: none; padding: 10px 16px; border-radius: 6px; display: inline-block; font-size: 14px;">
            ${doc.label}
          </a>
        </div>
      `).join('')}
    </div>
    <p>We look forward to hosting you!</p>
  `;
  return {
    subject: `[Lakshya 2026] Alumni Engagement Confirmation`,
    html: baseLayout(content),
  };
};

export const getAdminNotificationTemplate = ({ alumniName, email, contactNumber, rolesArray }) => {
  const content = `
    <h2 style="color: #fff;">New Priority Alumni Registration</h2>
    <p>A new alumni registration has been flagged for priority.</p>
    <ul>
      <li><strong>Name:</strong> ${alumniName}</li>
      <li><strong>Email:</strong> ${email}</li>
      <li><strong>Contact Number:</strong> ${contactNumber}</li>
      <li><strong>Roles Selected:</strong> ${rolesArray.join(', ')}</li>
    </ul>
    <p>Please schedule a 1:1 call with them at your earliest convenience.</p>
  `;
  return {
    subject: `[Lakshya 2026 Admin] Priority Alumni Registration - ${alumniName}`,
    html: baseLayout(content),
  };
};

export const getPasswordResetOTPTemplate = ({ otp, toName }) => {
  const content = `
    <h2 style="color: #fff;">Password Reset Request</h2>
    <p>Hi <strong>${toName || 'User'}</strong>,</p>
    <p>We received a request to reset the password for your <strong style="color: #C9933A;">Lakshya 2026</strong> account.</p>
    <p>Use the following OTP to verify your identity and set a new password:</p>
    <div style="background: #1a1a1a; border: 2px solid #3B82F6; border-radius: 8px; padding: 20px 10px; text-align: center; margin: 24px 0;">
      <span style="font-size: 32px; font-weight: bold; color: #60A5FA; letter-spacing: 6px; white-space: nowrap; display: inline-block; max-width: 100%;">${otp}</span>
    </div>
    <p style="color: #888; font-size: 13px;">This OTP will expire in <strong>10 minutes</strong>. If you did not request a password reset, please ignore this email — your password will remain unchanged.</p>
  `;
  return {
    subject: `[Lakshya 2026] Password Reset OTP`,
    html: baseLayout(content),
  };
};
