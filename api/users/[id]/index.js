/**
 * FindIT API - User by ID Route
 * GET /api/users/[id] - Get user details
 * PUT /api/users/[id] - Update user
 * DELETE /api/users/[id] - Delete user and related data (moderator only)
 */

const db = require('../../../lib/db');
const {
  handlePreflight,
  getRouteId,
  parseBody,
  mapUser,
  mapItem,
  mapClaim,
  isListingModerator,
  requireListingModerator,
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

    if (req.method === 'DELETE') {
      const body = await parseBody(req);
      const moderator = await requireListingModerator(req, db, body);

      if (!moderator) {
        return res.status(403).json({
          success: false,
          error: 'Only the mod account can delete users.',
        });
      }

      if (isListingModerator(user)) {
        return res.status(400).json({
          success: false,
          error: 'The moderator account cannot be deleted.',
        });
      }

      const itemsRes = await db.query('SELECT id FROM items WHERE finder_id = $1', [userId]);
      const userItemIds = itemsRes.rows.map((row) => row.id);

      const claimsRes = await db.query(
        'SELECT id FROM claims WHERE claimant_id = $1 OR item_id = ANY($2::text[])',
        [userId, userItemIds]
      );
      const relatedClaimIds = claimsRes.rows.map((row) => row.id);

      const notifDeleteRes = await db.query(
        `DELETE FROM notifications
         WHERE audience_user_id = $1
            OR target_id = ANY($2::text[])
            OR target_id = ANY($3::text[])`,
        [userId, userItemIds, relatedClaimIds]
      );

      const claimsDeleteRes = await db.query(
        'DELETE FROM claims WHERE claimant_id = $1 OR item_id = ANY($2::text[])',
        [userId, userItemIds]
      );
      const itemsDeleteRes = await db.query('DELETE FROM items WHERE finder_id = $1', [userId]);
      await db.query('UPDATE page_views SET user_id = NULL WHERE user_id = $1', [userId]);
      await db.query('DELETE FROM users WHERE id = $1', [userId]);

      return res.status(200).json({
        success: true,
        message: 'User account and related data deleted successfully',
        data: {
          userId,
          deletedItemsCount: itemsDeleteRes.rowCount || 0,
          deletedClaimsCount: claimsDeleteRes.rowCount || 0,
          deletedNotificationsCount: notifDeleteRes.rowCount || 0,
        },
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
