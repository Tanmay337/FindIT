/**
 * FindIT API - Auth Login Route
 * POST /api/auth/login - Login with student ID verification
 */

const db = require('../../lib/db');
const {
  handlePreflight,
  parseBody,
  generateId,
  mapUser,
  sendError,
} = require('../../lib/api-utils');

const generateToken = () =>
  `token_${Date.now()}_${Math.random().toString(36).substring(2, 15)}`;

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
    const studentId = typeof body.studentId === 'string' ? body.studentId.trim() : '';

    if (!studentId) {
      return res.status(400).json({
        success: false,
        error: 'Student ID is required',
      });
    }

    const result = await db.query(
      'SELECT id, name, short_name, initials, student_id, department, email, created_at FROM users WHERE student_id = $1',
      [studentId]
    );

    if (result.rows.length === 0) {
      const name = (typeof body.name === 'string' && body.name.trim()) || `User ${studentId}`;
      const initials = name
        .split(/\s+/)
        .map((n) => n[0])
        .join('')
        .toUpperCase()
        .substring(0, 2);
      const id = generateId('USR');
      const now = new Date().toISOString();

      const insertResult = await db.query(
        'INSERT INTO users (id, name, short_name, initials, student_id, department, email, created_at) VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING id, name, short_name, initials, student_id, department, email, created_at',
        [
          id,
          name,
          name.split(/\s+/)[0],
          initials,
          studentId,
          body.department || '',
          body.email || '',
          now,
        ]
      );

      return res.status(201).json({
        success: true,
        data: {
          user: mapUser(insertResult.rows[0]),
          token: generateToken(),
        },
      });
    }

    return res.status(200).json({
      success: true,
      data: {
        user: mapUser(result.rows[0]),
        token: generateToken(),
      },
    });
  } catch (error) {
    return sendError(res, error);
  }
};
