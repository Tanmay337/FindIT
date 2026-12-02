/**
 * FindIT API - Item by ID Route
 * GET /api/items/[id] - Get single item
 * PUT /api/items/[id] - Update item
 * DELETE /api/items/[id] - Delete item
 */

const db = require('../../../lib/db');

module.exports = async function(req, res) {
  try {
    const url = new URL(req.url, `http://${req.headers.host}`);
    const itemId = url.searchParams.get('id');

    if (!itemId) {
      return res.status(400).json({
        success: false,
        error: 'Item ID is required'
      });
    }

    const result = await db.query('SELECT * FROM items WHERE id = $1', [itemId]);

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Item not found'
      });
    }

    const item = result.rows[0];

    if (req.method === 'GET') {
      res.status(200).json({
        success: true,
        data: item
      });
      return;
    }

    if (req.method === 'PUT') {
      const updates = req.body;

      // Build update query dynamically
      const allowedFields = [
        'title', 'category', 'description', 'zone', 'location_detail',
        'date_found', 'custody_status', 'status', 'finder_id', 'finder_name',
        'secret_question', 'secret_answer', 'handover_note', 'private_photo', 'recovered_at'
      ];

      const updateFields = [];
      const values = [];
      let paramIndex = 1;

      for (const field of allowedFields) {
        const dbField = field === 'location_detail' ? 'location_detail' : field === 'date_found' ? 'date_found' : field;
        if (updates[field] !== undefined) {
          updateFields.push(`${dbField} = $${paramIndex}`);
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

      values.push(itemId);
      const updateQuery = `UPDATE items SET ${updateFields.join(', ')} WHERE id = $${paramIndex} RETURNING *`;
      const result = await db.query(updateQuery, values);

      res.status(200).json({
        success: true,
        data: result.rows[0]
      });
      return;
    }

    if (req.method === 'DELETE') {
      await db.query('DELETE FROM items WHERE id = $1', [itemId]);

      res.status(200).json({
        success: true,
        message: 'Item deleted successfully'
      });
      return;
    }

    res.status(405).json({
      success: false,
      error: 'Method not allowed'
    });
  } catch (error) {
    console.error('Error in item by ID API:', error);
    res.status(500).json({
      success: false,
      error: 'Internal server error'
    });
  }
};