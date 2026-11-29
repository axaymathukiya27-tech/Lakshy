# Regression Verification Report (REVIEW-09)
- **Backend**: `pricingEngine.service.js`, `coreMembers` public GETs, `alumni` admin GET, `soloRegister` free event, and `verifyInvite` confirmed paid team all verified at runtime (mocked DB).
- **Pre-Existing Warnings (Non-Blocking)**: `normalizedReferralCode` duplicate index warning, `RESEND_API_KEY` missing warning in test env, `--experimental-vm-modules` Node warning.

