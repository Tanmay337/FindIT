/**
 * FindIT API - Individual Notification Routes
 * GET /api/notifications/[id]
 * PUT /api/notifications/[id]
 * DELETE /api/notifications/[id]
 */

const db = require('../../../lib/db');
const {
  handlePreflight,
  getRouteId,
  parseBody,
  mapNotification,
  getAuthenticatedUser,
  requireAuthenticatedUser,
  isListingModerator,
  sendError,
} = require('../../../lib/api-utils');

module.exports = async function (req, res) {
  if (handlePreflight(req, res)) return;

  try {
    const notifId = getRouteId(req, 'notifications');

    if (!notifId) {
      return res.status(400).json({
        success: false,
        error: 'Notification ID is required',
      });
    }

    const result = await db.query('SELECT * FROM notifications WHERE id = $1', [notifId]);
    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Notification not found',
      });
    }

    const notification = result.rows[0];

    if (req.method === 'GET') {
      const viewer = await getAuthenticatedUser(req, db);
      if (
        notification.audience_user_id !== 'ALL' &&
        (!viewer || (notification.audience_user_id !== viewer.id && !isListingModerator(viewer)))
      ) {
        return res.status(403).json({ success: false, error: 'Access denied' });
      }
      return res.status(200).json({
        success: true,
        data: mapNotification(notification),
      });
    }

    if (req.method === 'PUT' || req.method === 'PATCH') {
      const authUser = await requireAuthenticatedUser(req, res, db);
      if (!authUser) return;
      if (
        notification.audience_user_id !== 'ALL' &&
        notification.audience_user_id !== authUser.id &&
        !isListingModerator(authUser)
      ) {
        return res.status(403).json({ success: false, error: 'Access denied' });
      }
      const updates = await parseBody(req);

      const updateFields = [];
      const values = [];
      let paramIndex = 1;

      if (updates.read !== undefined) {
        updateFields.push(`read = $${paramIndex}`);
        values.push(Boolean(updates.read));
        paramIndex++;
      }
      if (updates.message !== undefined) {
        updateFields.push(`message = $${paramIndex}`);
        values.push(updates.message);
        paramIndex++;
      }

      if (updateFields.length === 0) {
        return res.status(400).json({
          success: false,
          error: 'No valid fields to update',
        });
      }

      values.push(notifId);
      const updateQuery = `UPDATE notifications SET ${updateFields.join(', ')} WHERE id = $${paramIndex} RETURNING *`;
      const updateResult = await db.query(updateQuery, values);

      return res.status(200).json({
        success: true,
        data: mapNotification(updateResult.rows[0]),
      });
    }

    if (req.method === 'DELETE') {
      const authUser = await requireAuthenticatedUser(req, res, db);
      if (!authUser) return;
      if (notification.audience_user_id !== authUser.id && !isListingModerator(authUser)) {
        return res.status(403).json({ success: false, error: 'Access denied' });
      }
      await db.query('DELETE FROM notifications WHERE id = $1', [notifId]);
      return res.status(200).json({
        success: true,
        message: 'Notification deleted successfully',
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
