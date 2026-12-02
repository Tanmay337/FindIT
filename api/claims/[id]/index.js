/**
 * FindIT API - Claim by ID Route
 * GET /api/claims/[id] - Get claim details
 * PUT /api/claims/[id] - Review/approve/reject claim
 * DELETE /api/claims/[id] - Delete claim
 */

const db = require('../../../lib/db');

module.exports = async function(req, res) {
  try {
    const url = new URL(req.url, `http://${req.headers.host}`);
    const claimId = url.searchParams.get('id');

    if (!claimId) {
      return res.status(400).json({
        success: false,
        error: 'Claim ID is required'
      });
    }

    const result = await db.query('SELECT * FROM claims WHERE id = $1', [claimId]);

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Claim not found'
      });
    }

    const claim = result.rows[0];

    // Get item info for response
    const itemResult = await db.query('SELECT id, title, category, description FROM items WHERE id = $1', [claim.item_id]);
    const item = itemResult.rows[0] || null;

    if (req.method === 'GET') {
      res.status(200).json({
        success: true,
        data: {
          ...claim,
          item
        }
      });
      return;
    }

    if (req.method === 'PUT') {
      const updates = req.body;
      const { status, handover, reviewerNotes } = updates;
      const now = new Date().toISOString();

      // Validate status
      if (status && !['pending', 'approved', 'rejected'].includes(status)) {
        return res.status(400).json({
          success: false,
          error: 'Invalid status. Must be pending, approved, or rejected.'
        });
      }

      // Build update query
      const updateFields = [];
      const values = [];
      let paramIndex = 1;

      if (status !== undefined) {
        updateFields.push(`status = $${paramIndex}`);
        values.push(status);
        paramIndex++;
      }
      if (handover) {
        updateFields.push(`handover = $${paramIndex}`);
        values.push(JSON.stringify(handover));
        paramIndex++;
      }
      if (reviewerNotes) {
        updateFields.push(`reviewer_notes = $${paramIndex}`);
        values.push(reviewerNotes);
        paramIndex++;
      }
      if (status === 'approved' || status === 'rejected') {
        updateFields.push(`reviewed_at = $${paramIndex}`);
        values.push(now);
        paramIndex++;
      }

      if (updateFields.length === 0) {
        return res.status(400).json({
          success: false,
          error: 'No valid fields to update'
        });
      }

      values.push(claimId);
      const updateQuery = `UPDATE claims SET ${updateFields.join(', ')} WHERE id = $${paramIndex} RETURNING *`;
      const result = await db.query(updateQuery, values);

      // Update item status if approved
      if (status === 'approved') {
        await db.query('UPDATE items SET status = $1 WHERE id = $2', ['claimed', claim.item_id]);

        // Add notification for approval/rejection
        const claimantResult = await db.query('SELECT name FROM users WHERE id = $1', [claim.claimant_id]);
        const claimantName = claimantResult.rows[0]?.name || claim.claimant_name;

        const notificationType = status === 'approved' ? 'Claim Approved' : 'Claim Rejected';
        const notificationMessage = status === 'approved'
          ? `Your claim for ${item.title} was approved! Details unlocked.`
          : `Your claim for ${item.title} was rejected.`;

        await db.query(
          'INSERT INTO notifications (id, type, message, timestamp, read, target_view, target_id, audience_user_id) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)',
          [
            `NTF-${Date.now()}`, notificationType, notificationMessage,
            now, false, status === 'approved' ? 'handover' : 'my-claims', claimId, claim.claimant_id
          ]
        );
      }

      res.status(200).json({
        success: true,
        data: result.rows[0]
      });
      return;
    }

    if (req.method === 'DELETE') {
      await db.query('DELETE FROM claims WHERE id = $1', [claimId]);

      res.status(200).json({
        success: true,
        message: 'Claim deleted successfully'
      });
      return;
    }

    res.status(405).json({
      success: false,
      error: 'Method not allowed'
    });
  } catch (error) {
    console.error('Error in claim by ID API:', error);
    res.status(500).json({
      success: false,
      error: 'Internal server error'
    });
  }
};