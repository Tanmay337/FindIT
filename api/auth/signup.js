/**
 * FindIT API - Auth Sign Up Route
 * POST /api/auth/signup - Create a new student account
 */

const { handlePreflight, parseBody, sendError } = require('../../lib/api-utils');
const { registerStudent } = require('../../lib/auth');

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
    const outcome = await registerStudent(body);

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
