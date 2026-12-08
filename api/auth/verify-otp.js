/**
 * FindIT API - Verify OTP Route
 * POST /api/auth/verify-otp - Verify OTP for signup verification or password reset
 */

const { handlePreflight, parseBody, sendError } = require('../../lib/api-utils');
const { verifySignupOTP, verifyPasswordResetOTP } = require('../../lib/auth');

module.exports = async function (req, res) {
  if (handlePreflight(req, res)) return;

  try {
    if (req.method !== 'POST') {
      return res.status(405).json({
        success: false,
        error: 'Method not allowed',
      });
    }

    const body = await parseBody(req);
    const { purpose, ...payload } = body;

    let outcome;
    if (purpose === 'password_reset') {
      outcome = await verifyPasswordResetOTP(payload);
    } else {
      // Default to signup verification
      outcome = await verifySignupOTP(payload);
    }

    if (outcome.error) {
      return res.status(outcome.status).json({
        success: false,
        error: outcome.error,
      });
    }

    return res.status(outcome.status).json({
      success: true,
      data: outcome.data,
    });
  } catch (error) {
    return sendError(res, error);
  }
};