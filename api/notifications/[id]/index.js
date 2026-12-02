/**
 * FindIT API - Individual Notification Routes
 */

const db = require('../../../../lib/db');

const generateId = (prefix) => `${prefix}-${Date.now()}-${Math.floor(Math.random() * 10000)}`;

module.exports = async function(req, res) {
  try {
    const url = new URL(req.url, `http://${req.headers.host}`);
    const notifId = url.searchParams.get('id');

    if (!notifId) {
      return res.status(400).json({
        success: false,
        error: 'Notification ID is required'
      });
    }

    const result = await db.query('SELECT * FROM notifications WHERE id = $1', [notifId]);

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Notification not found'
      });
    }

    const notification = result.rows[0];

    if (req.method === 'GET') {
      res.status(200).json({
        success: true,
        data: notification
      });
      return;
    }

    if (req.method === 'PUT') {
      const updates = req.body;

      const updateFields = [];
      const values = [];
      let paramIndex = 1;

      if (updates.read !== undefined) {
        updateFields.push(`read = $${paramIndex}`);
        values.push(updates.read);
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
          error: 'No valid fields to update'
        });
      }

      values.push(notifId);
      const updateQuery = `UPDATE notifications SET ${updateFields.join(', ')} WHERE id = $${paramIndex} RETURNING *`;
      const result = await db.query(updateQuery, values);

      res.status(200).json({
        success: true,
        data: result.rows[0]
      });
      return;
    }

    if (req.method === 'DELETE') {
      await db.query('DELETE FROM notifications WHERE id = $1', [notifId]);
      res.status(200).json({
        success: true,
        message: 'Notification deleted successfully'
      });
      return;
    }

    res.status(405).json({
      success: false,
      error: 'Method not allowed'
    });
  } catch (error) {
    console.error('Error in notification by ID API:', error);
    res.status(500).json({
      success: false,
      error: 'Internal server error'
    });
  }
};