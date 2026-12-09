/**
 * FindIT API - Notifications Routes
 * GET /api/notifications - Get user notifications
 * POST /api/notifications - Create a notification
 * PUT /api/notifications - Mark all notifications as read for a user
 */

const db = require('../../lib/db');
const {
  handlePreflight,
  getRequestUrl,
  parseBody,
  generateId,
  parsePagination,
  mapNotification,
  getAuthenticatedUser,
  requireAuthenticatedUser,
  isListingModerator,
  sendError,
} = require('../../lib/api-utils');

module.exports = async function (req, res) {
  if (handlePreflight(req, res)) return;

  try {
    if (req.method === 'GET') {
      const url = getRequestUrl(req);
      const params = url.searchParams;
      const viewer = await getAuthenticatedUser(req, db);
      const isMod = Boolean(viewer && isListingModerator(viewer));

      const singleId = params.get('id');
      if (singleId) {
        const singleResult = await db.query('SELECT * FROM notifications WHERE id = $1', [singleId]);
        if (singleResult.rows.length === 0) {
          return res.status(404).json({ success: false, error: 'Notification not found' });
        }
        const notif = singleResult.rows[0];
        if (notif.audience_user_id !== 'ALL' && (!viewer || (notif.audience_user_id !== viewer.id && !isMod))) {
          return res.status(403).json({ success: false, error: 'Access denied' });
        }
        return res.status(200).json({
          success: true,
          data: mapNotification(notif),
        });
      }

      const requestedUserId = params.get('userId');
      const effectiveUserId = viewer ? viewer.id : null;
      const read = params.get('read');
      const { limit, offset } = parsePagination(params, 50, 500);

      let query = effectiveUserId
        ? 'SELECT * FROM notifications WHERE (audience_user_id = $1 OR audience_user_id = $2)'
        : 'SELECT * FROM notifications WHERE audience_user_id = $1';
      const queryParams = effectiveUserId
        ? [isMod && requestedUserId ? requestedUserId : effectiveUserId, 'ALL']
        : ['ALL'];
      let paramIndex = queryParams.length + 1;

      if (read === 'true' || read === 'false') {
        query += ` AND read = $${paramIndex}`;
        queryParams.push(read === 'true');
        paramIndex++;
      }

      query += ` ORDER BY timestamp DESC LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`;
      queryParams.push(limit, offset);

      const result = await db.query(query, queryParams);

      return res.status(200).json({
        success: true,
        data: result.rows.map(mapNotification),
      });
    }

    if (req.method === 'POST') {
      const authUser = await requireAuthenticatedUser(req, res, db);
      if (!authUser) return;
      const body = await parseBody(req);
      const { type, message, targetView, targetId, audienceUserId } = body;
      const now = new Date().toISOString();

      if (!type || !message) {
        return res.status(400).json({
          success: false,
          error: 'Type and message are required',
        });
      }

      const id = generateId('NTF');
      const insertQuery = `
        INSERT INTO notifications (id, type, message, timestamp, read, target_view, target_id, audience_user_id)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
        RETURNING *
      `;

      const values = [
        id,
        type,
        message,
        now,
        false,
        targetView || null,
        targetId || null,
        isListingModerator(authUser) ? audienceUserId || 'ALL' : authUser.id,
      ];
      const result = await db.query(insertQuery, values);

      return res.status(201).json({
        success: true,
        data: mapNotification(result.rows[0]),
      });
    }

    if (req.method === 'PUT') {
      const authUser = await requireAuthenticatedUser(req, res, db);
      if (!authUser) return;
      const url = getRequestUrl(req);
      const body = await parseBody(req);
      const markAllRead = url.searchParams.get('markAllRead') === 'true' || body.markAllRead === true;

      if (!markAllRead) {
        return res.status(400).json({
          success: false,
          error: 'markAllRead=true is required',
        });
      }

      await db.query(
        "UPDATE notifications SET read = TRUE WHERE (audience_user_id = $1 OR audience_user_id = 'ALL') AND read = FALSE",
        [authUser.id]
      );

      return res.status(200).json({
        success: true,
        message: 'All notifications marked as read',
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
