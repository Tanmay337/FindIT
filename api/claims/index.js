/**
 * FindIT API - Claims Routes
 * GET /api/claims - List claims (or fetch one via ?id=...)
 * POST /api/claims - Submit a new claim
 */

const db = require('../../lib/db');
const {
  handlePreflight,
  getRequestUrl,
  parseBody,
  generateId,
  parsePagination,
  mapClaim,
  mapClaimForViewer,
  getAuthenticatedUser,
  requireAuthenticatedUser,
  isListingModerator,
  sendError,
} = require('../../lib/api-utils');

const SORT_COLUMNS = {
  createdAt: 'created_at',
  created_at: 'created_at',
  reviewedAt: 'reviewed_at',
  reviewed_at: 'reviewed_at',
  status: 'status',
};

module.exports = async function (req, res) {
  if (handlePreflight(req, res)) return;

  try {
    if (req.method === 'GET') {
      const url = getRequestUrl(req);
      const params = url.searchParams;

      const viewer = await getAuthenticatedUser(req, db);
      if (!viewer) {
        return res.status(200).json({
          success: true,
          data: [],
          pagination: { total: 0, limit: 100, offset: 0, returned: 0 },
        });
      }

      const singleId = params.get('id');
      if (singleId) {
        const singleResult = await db.query(
          'SELECT c.*, i.finder_id FROM claims c LEFT JOIN items i ON i.id = c.item_id WHERE c.id = $1',
          [singleId]
        );
        if (singleResult.rows.length === 0) {
          return res.status(404).json({ success: false, error: 'Claim not found' });
        }
        const row = singleResult.rows[0];
        if (
          row.claimant_id !== viewer.id &&
          row.finder_id !== viewer.id &&
          !isListingModerator(viewer)
        ) {
          return res.status(403).json({ success: false, error: 'Access denied' });
        }
        return res.status(200).json({
          success: true,
          data: mapClaimForViewer(row, row.finder_id, viewer),
        });
      }

      const status = params.get('status') || 'all';
      const itemId = params.get('itemId');
      const claimantId = params.get('claimantId');
      const sortBy = SORT_COLUMNS[params.get('sortBy')] || 'created_at';
      const sortOrder = String(params.get('sortOrder') || 'desc').toUpperCase() === 'ASC' ? 'ASC' : 'DESC';
      const { limit, offset } = parsePagination(params, 100, 1000);

      const conditions = [];
      const queryParams = [];
      let paramIndex = 1;

      if (!isListingModerator(viewer)) {
        conditions.push(`(c.claimant_id = $${paramIndex} OR i.finder_id = $${paramIndex})`);
        queryParams.push(viewer.id);
        paramIndex++;
      }

      if (status !== 'all') {
        conditions.push(`c.status = $${paramIndex}`);
        queryParams.push(status);
        paramIndex++;
      }
      if (itemId) {
        conditions.push(`c.item_id = $${paramIndex}`);
        queryParams.push(itemId);
        paramIndex++;
      }
      if (claimantId) {
        conditions.push(`c.claimant_id = $${paramIndex}`);
        queryParams.push(claimantId);
        paramIndex++;
      }

      const whereClause = conditions.length > 0 ? ' WHERE ' + conditions.join(' AND ') : '';
      const countQuery = `SELECT COUNT(*)::int AS total FROM claims c LEFT JOIN items i ON i.id = c.item_id${whereClause}`;
      const dataQuery = `SELECT c.*, i.finder_id FROM claims c LEFT JOIN items i ON i.id = c.item_id${whereClause} ORDER BY c.${sortBy} ${sortOrder} LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`;

      const [countResult, result] = await Promise.all([
        db.query(countQuery, queryParams),
        db.query(dataQuery, [...queryParams, limit, offset]),
      ]);

      return res.status(200).json({
        success: true,
        data: result.rows.map((row) => mapClaimForViewer(row, row.finder_id, viewer)),
        pagination: {
          total: countResult.rows[0].total,
          limit,
          offset,
          returned: result.rows.length,
        },
      });
    }

    if (req.method === 'POST') {
      const authUser = await requireAuthenticatedUser(req, res, db);
      if (!authUser) return;

      const body = await parseBody(req);
      const { itemId, answer, note } = body;
      const claimantId = authUser.id;
      const actualClaimantName = authUser.name || 'Student';
      const now = new Date().toISOString();

      if (!itemId) {
        return res.status(400).json({
          success: false,
          error: 'Item ID is required',
        });
      }
      if (!answer || !String(answer).trim()) {
        return res.status(400).json({
          success: false,
          error: 'Answer to secret question is required',
        });
      }

      const itemResult = await db.query(
        "SELECT id, title, status, finder_id, COALESCE(listing_type, 'found') AS listing_type FROM items WHERE id = $1",
        [itemId]
      );
      if (itemResult.rows.length === 0) {
        return res.status(404).json({
          success: false,
          error: 'Item not found',
        });
      }

      const item = itemResult.rows[0];
      if (item.listing_type === 'lost') {
        return res.status(400).json({
          success: false,
          error: 'Claims cannot be submitted on a Lost Item alert.',
        });
      }
      if (item.status !== 'active') {
        return res.status(400).json({
          success: false,
          error: `Cannot claim an item with status: ${item.status}`,
        });
      }
      if (item.finder_id === claimantId) {
        return res.status(400).json({
          success: false,
          error: 'You cannot submit a claim on an item you reported',
        });
      }

      const existingClaims = await db.query(
        "SELECT id, claimant_id, status FROM claims WHERE item_id = $1 AND status IN ('pending', 'approved')",
        [itemId]
      );
      if (existingClaims.rows.some((c) => c.status === 'approved')) {
        return res.status(409).json({
          success: false,
          error: 'Another claim has already been approved for this item',
        });
      }
      if (existingClaims.rows.some((c) => c.claimant_id === claimantId && c.status === 'pending')) {
        return res.status(409).json({
          success: false,
          error: 'You already have a pending claim on this item',
        });
      }

      const id = generateId('CLM');
      const insertQuery = `
        INSERT INTO claims (
          id, item_id, claimant_id, claimant_name, answer, note,
          status, created_at, reviewed_at, handover
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
        RETURNING *
      `;

      const values = [
        id,
        itemId,
        claimantId,
        actualClaimantName,
        String(answer).trim(),
        note || '',
        'pending',
        now,
        null,
        null,
      ];

      const result = await db.query(insertQuery, values);
      const created = mapClaim(result.rows[0]);

      await Promise.all([
        db.query(
          'INSERT INTO notifications (id, type, message, timestamp, read, target_view, target_id, audience_user_id) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)',
          [
            generateId('NTF'),
            'New Ownership Claim',
            `${actualClaimantName} submitted claim ${id} for "${item.title}" (${item.id}).`,
            now,
            false,
            'review-claim',
            id,
            item.finder_id,
          ]
        ),
        db.query(
          'INSERT INTO notifications (id, type, message, timestamp, read, target_view, target_id, audience_user_id) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)',
          [
            generateId('NTF'),
            'Claim Submitted',
            `Your claim ${id} for "${item.title}" was sent to the finder for verification.`,
            now,
            false,
            'my-claims',
            id,
            claimantId,
          ]
        ),
      ]);

      return res.status(201).json({
        success: true,
        data: created,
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
