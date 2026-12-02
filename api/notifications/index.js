/**
 * FindIT API - Notifications Routes
 * GET /api/notifications - Get user notifications
 * PUT /api/notifications/:id/read - Mark notification as read
 * DELETE /api/notifications/:id - Delete notification
 */

const db = require('../../lib/db');

const generateId = (prefix) => `${prefix}-${Date.now()}-${Math.floor(Math.random() * 10000)}`;

module.exports = async function(req, res) {
  try {
    if (req.method === 'GET') {
      const url = new URL(req.url, `http://${req.headers.host}`);
      const params = url.searchParams;

      const userId = params.get('userId');
      const read = params.get('read');
      const limit = parseInt(params.get('limit')) || 50;
      const offset = parseInt(params.get('offset')) || 0;

      if (!userId) {
        return res.status(400).json({
          success: false,
          error: 'userId is required'
        });
      }

      let query = 'SELECT * FROM notifications WHERE audience_user_id = $1 OR audience_user_id = $2';
      let queryParams = [userId, 'ALL'];
      let paramIndex = 3;

      if (read !== null && read !== undefined) {
        query += ` AND read = $${paramIndex}`;
        queryParams.push(read === 'true');
        paramIndex++;
      }

      query += ' ORDER BY timestamp DESC LIMIT $' + paramIndex;
      queryParams.push(limit);
      paramIndex++;
      query += ' OFFSET $' + paramIndex;
      queryParams.push(offset);

      const result = await db.query(query, queryParams);

      res.status(200).json({
        success: true,
        data: result.rows
      });
    } else if (req.method === 'POST') {
      // Create a custom notification (for admin/testing)
      const body = req.body;

      const { type, message, targetView, targetId, audienceUserId, userId } = body;
      const now = new Date().toISOString();

      if (!type || !message) {
        return res.status(400).json({
          success: false,
          error: 'Type and message are required'
        });
      }

      const id = generateId('NTF');
      const insertQuery = `
        INSERT INTO notifications (id, type, message, timestamp, read, target_view, target_id, audience_user_id)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
        RETURNING *
      `;

      const values = [id, type, message, now, false, targetView || null, targetId || null, audienceUserId || 'ALL'];
      const result = await db.query(insertQuery, values);

      res.status(201).json({
        success: true,
        data: result.rows[0]
      });
    } else {
      res.status(405).json({
        success: false,
        error: 'Method not allowed'
      });
    }
  } catch (error) {
    console.error('Error in notifications API:', error);
    res.status(500).json({
      success: false,
      error: 'Internal server error'
    });
  }
};