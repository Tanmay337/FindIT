/**
 * FindIT API - Unified Auth Catch-All Route
 * Handles all auth endpoints under /api/auth/* to stay within Vercel Hobby plan function limits (max 12 functions).
 * Routes handled:
 * - POST /api/auth/login
 * - POST /api/auth/signup
 * - POST /api/auth/send-otp
 * - POST /api/auth/verify-otp
 * - POST /api/auth/reset-password
 */

const { handlePreflight, parseBody, sendError } = require('../../lib/api-utils');
const { 
  authenticateStudent, 
  registerStudent, 
  sendSignupOTP, 
  verifySignupOTP, 
  sendPasswordResetOTP, 
  verifyPasswordResetOTP 
} = require('../../lib/auth');

module.exports = async function (req, res) {
  if (handlePreflight(req, res)) return;

  try {
    if (req.method !== 'POST') {
      return res.status(405).json({
        success: false,
        error: 'Method not allowed',
      });
    }

    // Extract action from query.action (array) or URL path
    let action = '';
    if (req.query && req.query.action) {
      action = Array.isArray(req.query.action) ? req.query.action[0] : req.query.action;
    } else {
      const parts = req.url.split('?')[0].split('/').filter(Boolean);
      // expected path: /api/auth/<action>
      const authIdx = parts.indexOf('auth');
      if (authIdx !== -1 && parts[authIdx + 1]) {
        action = parts[authIdx + 1];
      }
    }

    const body = await parseBody(req);

    switch (action) {
      case 'login': {
        const { studentId, password } = body;
        if (!studentId || !password) {
          return res.status(400).json({
            success: false,
            error: 'Student ID and password are required',
          });
        }
        const user = await authenticateStudent({ studentId, password });
        return res.status(200).json({
          success: true,
          data: user,
          message: 'Sign in successful',
        });
      }

      case 'signup': {
        const { name, studentId, department, email, phone, verificationMethod, password } = body;
        if (!name || !studentId || !password) {
          return res.status(400).json({
            success: false,
            error: 'Name, Student ID, and password are required',
          });
        }
        const user = await registerStudent({
          name,
          studentId,
          department,
          email,
          phone,
          verificationMethod,
          password,
        });
        return res.status(201).json({
          success: true,
          data: user,
          message: 'Registration initiated. Verification OTP sent.',
        });
      }

      case 'send-otp': {
        const { purpose, ...payload } = body;
        let outcome;
        if (purpose === 'password_reset') {
          outcome = await sendPasswordResetOTP(payload);
        } else {
          outcome = await sendSignupOTP(payload);
        }
        return res.status(200).json({
          success: true,
          data: outcome,
          message: 'OTP sent successfully',
        });
      }

      case 'verify-otp': {
        const { purpose, ...payload } = body;
        let outcome;
        if (purpose === 'password_reset') {
          outcome = await verifyPasswordResetOTP(payload);
        } else {
          outcome = await verifySignupOTP(payload);
        }
        return res.status(200).json({
          success: true,
          data: outcome,
          message: 'OTP verified successfully',
        });
      }

      case 'reset-password': {
        const outcome = await verifyPasswordResetOTP({
          ...body,
          purpose: 'password_reset',
        });
        return res.status(200).json({
          success: true,
          data: outcome,
          message: 'Password reset successfully',
        });
      }

      default:
        return res.status(404).json({
          success: false,
          error: `Auth endpoint not found: ${action}`,
        });
    }
  } catch (error) {
    return sendError(res, error);
  }
};
