/**
 * FindIT API - Claim by ID Route
 * GET /api/claims/[id] - Get claim details
 * PUT /api/claims/[id] - Review/approve/reject claim
 * DELETE /api/claims/[id] - Delete claim
 */

const db = require('../../../lib/db');
const {
  handlePreflight,
  getRouteId,
  parseBody,
  generateId,
  mapClaimForViewer,
  mapItemForViewer,
  getAuthenticatedUser,
  requireAuthenticatedUser,
  generateHandoverCode,
  isListingModerator,
  sendError,
} = require('../../../lib/api-utils');

module.exports = async function (req, res) {
  if (handlePreflight(req, res)) return;

  try {
    const claimId = getRouteId(req, 'claims');

    if (!claimId) {
      return res.status(400).json({
        success: false,
        error: 'Claim ID is required',
      });
    }

    const result = await db.query('SELECT * FROM claims WHERE id = $1', [claimId]);
    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Claim not found',
      });
    }

    const claim = result.rows[0];
    const itemResult = await db.query('SELECT * FROM items WHERE id = $1', [claim.item_id]);
    const item = itemResult.rows[0] || null;

    if (req.method === 'GET') {
      const viewer = await getAuthenticatedUser(req, db);
      const isMod = Boolean(viewer && isListingModerator(viewer));
      const finderId = item ? item.finder_id : '';
      if (!viewer || (viewer.id !== claim.claimant_id && viewer.id !== finderId && !isMod)) {
        return res.status(403).json({ success: false, error: 'Access denied' });
      }
      const approvedSet = claim.status === 'approved' && viewer.id === claim.claimant_id
        ? new Set([claim.item_id])
        : new Set();
      return res.status(200).json({
        success: true,
        data: {
          ...mapClaimForViewer(claim, finderId, viewer),
          item: mapItemForViewer(item, viewer, approvedSet),
        },
      });
    }

    if (req.method === 'PUT' || req.method === 'PATCH') {
      const authUser = await requireAuthenticatedUser(req, res, db);
      if (!authUser) return;

      const isMod = isListingModerator(authUser);
      if (!item || (item.finder_id !== authUser.id && !isMod)) {
        return res.status(403).json({
          success: false,
          error: 'Only the item finder or moderator can review this claim.',
        });
      }

      const updates = await parseBody(req);
      const { status, handover, reviewerNotes } = updates;
      const now = new Date().toISOString();

      if (status && !['pending', 'approved', 'rejected'].includes(status)) {
        return res.status(400).json({
          success: false,
          error: 'Invalid status. Must be pending, approved, or rejected.',
        });
      }

      if (status === 'approved') {
        if (!item || item.status !== 'active') {
          return res.status(400).json({
            success: false,
            error: 'Cannot approve a claim for an inactive or recovered item',
          });
        }
        const anotherApproved = await db.query(
          "SELECT id FROM claims WHERE item_id = $1 AND status = 'approved' AND id <> $2 LIMIT 1",
          [claim.item_id, claimId]
        );
        if (anotherApproved.rows.length > 0) {
          return res.status(409).json({
            success: false,
            error: `Claim ${anotherApproved.rows[0].id} is already approved for this item`,
          });
        }
      }

      const updateFields = [];
      const values = [];
      let paramIndex = 1;

      if (status !== undefined) {
        updateFields.push(`status = $${paramIndex}`);
        values.push(status);
        paramIndex++;
      }

      let storedHandover = handover;
      if (status === 'approved') {
        const code = generateHandoverCode();
        storedHandover = {
          ...(handover && typeof handover === 'object' ? handover : {}),
          verificationCode: code,
        };
      }

      if (storedHandover !== undefined) {
        updateFields.push(`handover = $${paramIndex}`);
        values.push(storedHandover ? JSON.stringify(storedHandover) : null);
        paramIndex++;
      }
      if (reviewerNotes !== undefined) {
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
          error: 'No valid fields to update',
        });
      }

      values.push(claimId);
      const updateQuery = `UPDATE claims SET ${updateFields.join(', ')} WHERE id = $${paramIndex} RETURNING *`;
      const updateResult = await db.query(updateQuery, values);
      const updated = mapClaimForViewer(updateResult.rows[0], item.finder_id, authUser);

      const itemTitle = item ? item.title : 'Found item';
      if (status === 'approved') {
        const notifications = [
          db.query(
            'INSERT INTO notifications (id, type, message, timestamp, read, target_view, target_id, audience_user_id) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)',
            [
              generateId('NTF'),
              'Claim Approved',
              `Your claim ${claimId} for "${itemTitle}" was approved! Check My Claims or the item page for pickup details and your 6-digit handover code.`,
              now,
              false,
              'handover',
              claimId,
              claim.claimant_id,
            ]
          ),
        ];
        if (item && item.finder_id) {
          notifications.push(
            db.query(
              'INSERT INTO notifications (id, type, message, timestamp, read, target_view, target_id, audience_user_id) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)',
              [
                generateId('NTF'),
                'Claim Approved',
                `You approved claim ${claimId} by ${updated.claimantName} for "${itemTitle}". Ask for their 6-digit handover code when handing over the item.`,
                now,
                false,
                'handover',
                claimId,
                item.finder_id,
              ]
            )
          );
        }
        await Promise.all(notifications);
      } else if (status === 'rejected') {
        const notifications = [
          db.query(
            'INSERT INTO notifications (id, type, message, timestamp, read, target_view, target_id, audience_user_id) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)',
            [
              generateId('NTF'),
              'Claim Rejected',
              `Your claim ${claimId} for "${itemTitle}" was not approved by the finder.`,
              now,
              false,
              'my-claims',
              claimId,
              claim.claimant_id,
            ]
          ),
        ];
        if (item && item.finder_id) {
          notifications.push(
            db.query(
              'INSERT INTO notifications (id, type, message, timestamp, read, target_view, target_id, audience_user_id) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)',
              [
                generateId('NTF'),
                'Claim Rejected',
                `You rejected claim ${claimId} for "${itemTitle}". Listing remains active.`,
                now,
                false,
                'my-reports',
                claim.item_id,
                item.finder_id,
              ]
            )
          );
        }
        await Promise.all(notifications);
      }

      return res.status(200).json({
        success: true,
        data: updated,
      });
    }

    if (req.method === 'DELETE') {
      const authUser = await requireAuthenticatedUser(req, res, db);
      if (!authUser) return;

      const isMod = isListingModerator(authUser);
      const isOwner = claim.claimant_id === authUser.id;
      if (!isOwner && !isMod) {
        return res.status(403).json({
          success: false,
          error: 'Only the claimant or moderator can withdraw this claim.',
        });
      }
      if (!isMod && claim.status === 'approved') {
        return res.status(400).json({
          success: false,
          error: 'Approved claims cannot be withdrawn directly.',
        });
      }

      await db.query('DELETE FROM notifications WHERE target_id = $1', [claimId]);
      await db.query('DELETE FROM claims WHERE id = $1', [claimId]);
      return res.status(200).json({
        success: true,
        message: 'Claim withdrawn successfully',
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
