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
  sendError,
} = require('../../lib/api-utils');

module.exports = async function (req, res) {
  if (handlePreflight(req, res)) return;

  try {
    if (req.method === 'GET') {
      const url = getRequestUrl(req);
      const params = url.searchParams;

      const singleId = params.get('id');
      if (singleId) {
        const singleResult = await db.query('SELECT * FROM notifications WHERE id = $1', [singleId]);
        if (singleResult.rows.length === 0) {
          return res.status(404).json({ success: false, error: 'Notification not found' });
        }
        return res.status(200).json({
          success: true,
          data: mapNotification(singleResult.rows[0]),
        });
      }

      const userId = params.get('userId');
      const read = params.get('read');
      const { limit, offset } = parsePagination(params, 50, 500);

      if (!userId) {
        return res.status(400).json({
          success: false,
          error: 'userId is required',
        });
      }

      let query =
        'SELECT * FROM notifications WHERE (audience_user_id = $1 OR audience_user_id = $2)';
      const queryParams = [userId, 'ALL'];
      let paramIndex = 3;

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
        audienceUserId || 'ALL',
      ];
      const result = await db.query(insertQuery, values);

      return res.status(201).json({
        success: true,
        data: mapNotification(result.rows[0]),
      });
    }

    if (req.method === 'PUT') {
      const url = getRequestUrl(req);
      const body = await parseBody(req);
      const userId = url.searchParams.get('userId') || body.userId;
      const markAllRead = url.searchParams.get('markAllRead') === 'true' || body.markAllRead === true;

      if (!markAllRead || !userId) {
        return res.status(400).json({
          success: false,
          error: 'userId and markAllRead=true are required',
        });
      }

      await db.query(
        "UPDATE notifications SET read = TRUE WHERE (audience_user_id = $1 OR audience_user_id = 'ALL') AND read = FALSE",
        [userId]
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
