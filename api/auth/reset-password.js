/**
 * FindIT API - Reset Password Route
 * POST /api/auth/reset-password - Reset password after OTP verification
 */

const { handlePreflight, parseBody, sendError } = require('../../lib/api-utils');
const { verifyPasswordResetOTP } = require('../../lib/auth');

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
    const outcome = await verifyPasswordResetOTP({
      ...body,
      purpose: 'password_reset',
    });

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