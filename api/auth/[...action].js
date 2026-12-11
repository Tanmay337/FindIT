/**
 * FindIT API - Unified Auth Catch-All Route
 * Handles all auth endpoints under /api/auth/* to stay within Vercel Hobby plan function limits (max 12 functions).
 * Routes handled:
 * - GET  /api/auth/roster?studentId=...
 * - POST /api/auth/send-otp
 * - POST /api/auth/login
 * - POST /api/auth/login-otp
 * - POST /api/auth/signup
 * - POST /api/auth/reset-password
 */

const { handlePreflight, parseBody, sendError } = require('../../lib/api-utils');
const {
  authenticateStudent,
  authenticateWithEmailOtp,
  lookupRosterStudent,
  registerStudent,
  requestEmailOtp,
  resetStudentPassword,
} = require('../../lib/auth');

module.exports = async function (req, res) {
  if (handlePreflight(req, res)) return;

  try {
    let action = '';
    if (req.query && req.query.action) {
      action = Array.isArray(req.query.action) ? req.query.action[0] : req.query.action;
    } else {
      const parts = String(req.url || '').split('?')[0].split('/').filter(Boolean);
      const authIdx = parts.indexOf('auth');
      if (authIdx !== -1 && parts[authIdx + 1]) {
        action = parts[authIdx + 1];
      }
    }

    if (req.method === 'GET' && action === 'roster') {
      const studentId =
        (req.query && req.query.studentId) ||
        new URL(req.url || '/', 'http://localhost').searchParams.get('studentId') ||
        '';
      const result = await lookupRosterStudent(studentId);
      if (result.error) {
        return res.status(result.status).json({
          success: false,
          error: result.error,
        });
      }
      return res.status(result.status).json({
        success: true,
        data: result.data,
      });
    }

    if (req.method !== 'POST') {
      return res.status(405).json({
        success: false,
        error: 'Method not allowed',
      });
    }

    const body = await parseBody(req);

    switch (action) {
      case 'send-otp': {
        const result = await requestEmailOtp(body);
        if (result.error) {
          return res.status(result.status).json({
            success: false,
            error: result.error,
          });
        }
        return res.status(result.status).json({
          success: true,
          data: result.data,
          message: result.data.message,
        });
      }

      case 'login': {
        const result = await authenticateStudent(body);
        if (result.error) {
          return res.status(result.status).json({
            success: false,
            error: result.error,
          });
        }
        return res.status(result.status).json({
          success: true,
          data: result.data,
          message: 'Sign in successful',
        });
      }

      case 'login-otp': {
        const result = await authenticateWithEmailOtp(body);
        if (result.error) {
          return res.status(result.status).json({
            success: false,
            error: result.error,
          });
        }
        return res.status(result.status).json({
          success: true,
          data: result.data,
          message: 'Sign in successful',
        });
      }

      case 'signup': {
        const result = await registerStudent(body);
        if (result.error) {
          return res.status(result.status).json({
            success: false,
            error: result.error,
          });
        }
        return res.status(result.status).json({
          success: true,
          data: result.data,
          message: 'Account created successfully',
        });
      }

      case 'reset-password': {
        const result = await resetStudentPassword(body);
        if (result.error) {
          return res.status(result.status).json({
            success: false,
            error: result.error,
          });
        }
        return res.status(result.status).json({
          success: true,
          data: result.data,
          message: result.data.message,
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
