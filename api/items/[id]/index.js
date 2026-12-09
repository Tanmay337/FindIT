/**
 * FindIT API - Item by ID Route
 * GET /api/items/[id] - Get single item
 * PUT /api/items/[id] - Update item
 * DELETE /api/items/[id] - Delete item
 */

const db = require('../../../lib/db');
const {
  handlePreflight,
  getRouteId,
  parseBody,
  generateId,
  mapItemForViewer,
  getAuthenticatedUser,
  requireAuthenticatedUser,
  ensureExtendedSchema,
  deriveLegacyHandoverCode,
  isListingModerator,
  requireListingModerator,
  sendError,
} = require('../../../lib/api-utils');

const ITEM_FIELD_MAP = {
  title: 'title',
  category: 'category',
  description: 'description',
  zone: 'zone',
  locationDetail: 'location_detail',
  location_detail: 'location_detail',
  dateFound: 'date_found',
  date_found: 'date_found',
  custodyStatus: 'custody_status',
  custody_status: 'custody_status',
  status: 'status',
  listingType: 'listing_type',
  listing_type: 'listing_type',
  finderId: 'finder_id',
  finder_id: 'finder_id',
  finderName: 'finder_name',
  finder_name: 'finder_name',
  secretQuestion: 'secret_question',
  secret_question: 'secret_question',
  secretAnswer: 'secret_answer',
  secret_answer: 'secret_answer',
  handoverNote: 'handover_note',
  handover_note: 'handover_note',
  privatePhoto: 'private_photo',
  private_photo: 'private_photo',
  recoveredAt: 'recovered_at',
  recovered_at: 'recovered_at',
};

module.exports = async function (req, res) {
  if (handlePreflight(req, res)) return;

  try {
    await ensureExtendedSchema(db);
    const itemId = getRouteId(req, 'items');

    if (!itemId) {
      return res.status(400).json({
        success: false,
        error: 'Item ID is required',
      });
    }

    const existingResult = await db.query('SELECT * FROM items WHERE id = $1', [itemId]);
    if (existingResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Item not found',
      });
    }

    const existingItem = existingResult.rows[0];

    if (req.method === 'GET') {
      const viewer = await getAuthenticatedUser(req, db);
      const approvedSet = new Set();
      if (viewer) {
        const appRes = await db.query(
          "SELECT item_id FROM claims WHERE item_id = $1 AND claimant_id = $2 AND status = 'approved' LIMIT 1",
          [itemId, viewer.id]
        );
        if (appRes.rows.length > 0) approvedSet.add(itemId);
      }
      return res.status(200).json({
        success: true,
        data: mapItemForViewer(existingItem, viewer, approvedSet),
      });
    }

    if (req.method === 'PUT' || req.method === 'PATCH') {
      const authUser = await requireAuthenticatedUser(req, res, db);
      if (!authUser) return;

      const isMod = isListingModerator(authUser);
      if (existingItem.finder_id !== authUser.id && !isMod) {
        return res.status(403).json({
          success: false,
          error: 'Only the item finder or moderator can update this listing.',
        });
      }

      const updates = await parseBody(req);

      if (updates.status && !['active', 'recovered'].includes(updates.status)) {
        return res.status(400).json({
          success: false,
          error: 'Invalid status. Must be active or recovered.',
        });
      }

      const assignedColumns = new Map();
      const editableKeys = new Set([
        'title',
        'category',
        'description',
        'zone',
        'locationDetail',
        'location_detail',
        'custodyStatus',
        'custody_status',
        'status',
        'handoverNote',
        'handover_note',
        'recoveredAt',
        'recovered_at',
      ]);
      for (const [key, val] of Object.entries(updates)) {
        if (!editableKeys.has(key)) continue;
        const dbColumn = ITEM_FIELD_MAP[key];
        if (dbColumn && val !== undefined) {
          assignedColumns.set(dbColumn, val);
        }
      }

      const now = new Date().toISOString();
      const markingRecovered =
        assignedColumns.get('status') === 'recovered' && existingItem.status !== 'recovered';

      let verifiedClaimRow = null;
      if (markingRecovered) {
        const approvedRes = await db.query(
          "SELECT * FROM claims WHERE item_id = $1 AND status = 'approved' ORDER BY reviewed_at DESC NULLS LAST LIMIT 1",
          [itemId]
        );
        if (approvedRes.rows.length > 0) {
          verifiedClaimRow = approvedRes.rows[0];
          let claimHandover = verifiedClaimRow.handover || {};
          if (typeof claimHandover === 'string') {
            try {
              claimHandover = JSON.parse(claimHandover);
            } catch {
              claimHandover = {};
            }
          }
          const expectedCode = String(
            (claimHandover && claimHandover.verificationCode) ||
              deriveLegacyHandoverCode(verifiedClaimRow.id)
          ).trim();
          const submittedCode = String(updates.handoverCode || '').trim();
          if (!submittedCode || submittedCode !== expectedCode) {
            return res.status(400).json({
              success: false,
              error:
                'Handover verification code does not match. Ask the owner for the 6-digit code shown in their My Claims section.',
            });
          }
          const updatedHandover = {
            ...claimHandover,
            verificationCode: expectedCode,
            verifiedAt: now,
          };
          await db.query('UPDATE claims SET handover = $1 WHERE id = $2', [
            JSON.stringify(updatedHandover),
            verifiedClaimRow.id,
          ]);
        }

        if (!assignedColumns.has('recovered_at')) {
          assignedColumns.set('recovered_at', now);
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
      for (const [col, val] of assignedColumns.entries()) {
        updateFields.push(`${col} = $${paramIndex}`);
        values.push(val);
        paramIndex++;
      }

      values.push(itemId);
      const updateQuery = `UPDATE items SET ${updateFields.join(', ')} WHERE id = $${paramIndex} RETURNING *`;
      const updateResult = await db.query(updateQuery, values);
      const updated = mapItemForViewer(updateResult.rows[0], authUser);

      if (markingRecovered) {
        const approvedClaimId = verifiedClaimRow ? verifiedClaimRow.id : null;

        await db.query(
          'INSERT INTO notifications (id, type, message, timestamp, read, target_view, target_id, audience_user_id) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)',
          [
            generateId('NTF'),
            'Item Recovered',
            `"${updated.title}" (${updated.id}) handover code verified — item marked as recovered.`,
            now,
            false,
            approvedClaimId ? 'handover' : 'browse',
            approvedClaimId,
            'ALL',
          ]
        );
      }

      return res.status(200).json({
        success: true,
        data: updated,
      });
    }

    if (req.method === 'DELETE') {
      const moderator = await requireListingModerator(req, db);

      if (!moderator) {
        return res.status(403).json({
          success: false,
          error: 'Only the mod account can remove listings.',
        });
      }

      const claimsRes = await db.query('SELECT id FROM claims WHERE item_id = $1', [itemId]);
      const claimIds = claimsRes.rows.map((row) => row.id);

      const notifDeleteRes = await db.query(
        `DELETE FROM notifications
         WHERE target_id = $1
            OR target_id = ANY($2::text[])
            OR message ILIKE $3`,
        [itemId, claimIds, `%${itemId}%`]
      );

      const claimsDeleteRes = await db.query('DELETE FROM claims WHERE item_id = $1', [itemId]);
      await db.query('DELETE FROM items WHERE id = $1', [itemId]);

      return res.status(200).json({
        success: true,
        message: 'Listing and related data removed successfully',
        data: {
          itemId,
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
