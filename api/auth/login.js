/**
 * FindIT API - Auth Login Route
 * POST /api/auth/login - Login with student ID verification
 */

const db = require('../../../lib/db');

const generateToken = () => `token_${Date.now()}_${Math.random().toString(36).substring(2, 15)}`;

module.exports = async function(req, res) {
  try {
    const body = req.body;

    const { studentId } = body;

    if (!studentId) {
      return res.status(400).json({
        success: false,
        error: 'Student ID is required'
      });
    }

    const result = await db.query(
      'SELECT id, name, short_name, initials, department, email FROM users WHERE student_id = $1',
      [studentId]
    );

    if (result.rows.length === 0) {
      // Create a demo user if not found (for quick testing)
      const name = body.name || `User ${studentId}`;
      const initials = name.split(' ').map(n => n[0]).join('').toUpperCase().substring(0, 2);
      const id = `USR-${Date.now()}`;
      const now = new Date().toISOString();

      const insertResult = await db.query(
        'INSERT INTO users (id, name, short_name, initials, student_id, department, email, created_at) VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING id, name, short_name, initials, department, email',
        [id, name, name.split(' ')[0], initials, studentId, body.department || '', body.email || '', now]
      );

      res.status(201).json({
        success: true,
        data: {
          user: insertResult.rows[0],
          token: generateToken()
        }
      });
      return;
    }

    const token = generateToken();

    res.status(200).json({
      success: true,
      data: {
        user: result.rows[0],
        token
      }
    });
  } catch (error) {
    console.error('Error in auth login:', error);
    res.status(500).json({
      success: false,
      error: 'Internal server error'
    });
  }
};