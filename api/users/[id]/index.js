/**
 * FindIT API - User by ID Route
 * GET /api/users/[id] - Get user details
 * PUT /api/users/[id] - Update user
 */

const db = require('../../../lib/db');
const {
  handlePreflight,
  getRouteId,
  parseBody,
  mapUser,
  mapItem,
  mapClaim,
  sendError,
} = require('../../../lib/api-utils');

const FIELD_COLUMN_MAP = {
  name: 'name',
  shortName: 'short_name',
  short_name: 'short_name',
  initials: 'initials',
  department: 'department',
  email: 'email',
};

module.exports = async function (req, res) {
  if (handlePreflight(req, res)) return;

  try {
    const userId = getRouteId(req, 'users');

    if (!userId) {
      return res.status(400).json({
        success: false,
        error: 'User ID is required',
      });
    }

    const result = await db.query(
      'SELECT id, name, short_name, initials, student_id, department, email, created_at FROM users WHERE id = $1',
      [userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'User not found',
      });
    }

    const user = result.rows[0];

    if (req.method === 'GET') {
      const [itemsResult, claimsResult] = await Promise.all([
        db.query('SELECT * FROM items WHERE finder_id = $1 AND status = $2', [userId, 'active']),
        db.query('SELECT * FROM claims WHERE claimant_id = $1 AND status = $2', [userId, 'pending']),
      ]);

      return res.status(200).json({
        success: true,
        data: {
          user: mapUser(user),
          activeItems: itemsResult.rows.map(mapItem),
          pendingClaims: claimsResult.rows.map(mapClaim),
        },
      });
    }

    if (req.method === 'PUT') {
      const updates = await parseBody(req);
      const assignedColumns = new Map();

      for (const [key, value] of Object.entries(updates)) {
        const column = FIELD_COLUMN_MAP[key];
        if (column && value !== undefined) {
          assignedColumns.set(column, value);
        }
      }

      if (assignedColumns.size === 0) {
        return res.status(400).json({
          success: false,
          error: 'No valid fields to update',
        });
      }

      const updateFields = [];
      const values = [];
      let paramIndex = 1;
      for (const [column, value] of assignedColumns.entries()) {
        updateFields.push(`${column} = $${paramIndex}`);
        values.push(value);
        paramIndex++;
      }

      values.push(userId);
      const updateQuery = `UPDATE users SET ${updateFields.join(', ')} WHERE id = $${paramIndex} RETURNING id, name, short_name, initials, student_id, department, email, created_at`;
      const updateResult = await db.query(updateQuery, values);

      return res.status(200).json({
        success: true,
        data: mapUser(updateResult.rows[0]),
      });
    }

    return res.status(405).json({
      success: false,
      error: 'Method not allowed',
    });
  } catch (error) {
    return sendError(res, error);
  }
};
