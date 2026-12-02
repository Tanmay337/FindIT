/**
 * FindIT API - User by ID Route
 * GET /api/users/:id - Get user details
 * PUT /api/users/:id - Update user
 */

const db = require('../../../../lib/db');

const generateId = (prefix) => `${prefix}-${Date.now()}-${Math.floor(Math.random() * 10000)}`;

module.exports = async function(req, res) {
  try {
    const url = new URL(req.url, `http://${req.headers.host}`);
    const userId = url.searchParams.get('id');

    if (!userId) {
      return res.status(400).json({
        success: false,
        error: 'User ID is required'
      });
    }

    const result = await db.query(
      'SELECT id, name, short_name, initials, student_id, department, email, created_at FROM users WHERE id = $1',
      [userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'User not found'
      });
    }

    const user = result.rows[0];

    if (req.method === 'GET') {
      // Get user's active items and pending claims
      const [itemsResult, claimsResult] = await Promise.all([
        db.query('SELECT * FROM items WHERE finder_id = $1 AND status = $2', [userId, 'active']),
        db.query('SELECT * FROM claims WHERE claimant_id = $1 AND status = $2', [userId, 'pending'])
      ]);

      res.status(200).json({
        success: true,
        data: {
          user,
          activeItems: itemsResult.rows,
          pendingClaims: claimsResult.rows
        }
      });
      return;
    }

    if (req.method === 'PUT') {
      const updates = req.body;

      const allowedFields = ['name', 'short_name', 'initials', 'department', 'email'];
      const updateFields = [];
      const values = [];
      let paramIndex = 1;

      for (const field of allowedFields) {
        if (updates[field] !== undefined) {
          updateFields.push(`${field} = $${paramIndex}`);
          values.push(updates[field]);
          paramIndex++;
        }
      }

      if (updateFields.length === 0) {
        return res.status(400).json({
          success: false,
          error: 'No valid fields to update'
        });
      }

      values.push(userId);
      const updateQuery = `UPDATE users SET ${updateFields.join(', ')} WHERE id = $${paramIndex} RETURNING id, name, short_name, initials, student_id, department, email, created_at`;
      const result = await db.query(updateQuery, values);

      res.status(200).json({
        success: true,
        data: result.rows[0]
      });
      return;
    }

    res.status(405).json({
      success: false,
      error: 'Method not allowed'
    });
  } catch (error) {
    console.error('Error in user by ID API:', error);
    res.status(500).json({
      success: false,
      error: 'Internal server error'
    });
  }
};