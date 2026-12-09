/**
 * FindIT API - Items Routes
 * GET /api/items - List items (or fetch one via ?id=...)
 * POST /api/items - Create new item
 */

const db = require('../../lib/db');
const {
  handlePreflight,
  getRequestUrl,
  parseBody,
  generateId,
  parsePagination,
  mapItem,
  mapItemForViewer,
  getAuthenticatedUser,
  requireAuthenticatedUser,
  ensureExtendedSchema,
  sendError,
} = require('../../lib/api-utils');

const SORT_COLUMNS = {
  reportedAt: 'reported_at',
  reported_at: 'reported_at',
  dateFound: 'date_found',
  date_found: 'date_found',
  title: 'title',
  category: 'category',
  zone: 'zone',
  status: 'status',
};

module.exports = async function (req, res) {
  if (handlePreflight(req, res)) return;

  try {
    await ensureExtendedSchema(db);

    if (req.method === 'GET') {
      const url = getRequestUrl(req);
      const params = url.searchParams;
      const viewer = await getAuthenticatedUser(req, db);

      let approvedClaimItemIds = new Set();
      if (viewer) {
        const approvedRes = await db.query(
          "SELECT item_id FROM claims WHERE claimant_id = $1 AND status = 'approved'",
          [viewer.id]
        );
        approvedClaimItemIds = new Set(approvedRes.rows.map((r) => r.item_id));
      }

      const singleId = params.get('id');
      if (singleId) {
        const singleResult = await db.query('SELECT * FROM items WHERE id = $1', [singleId]);
        if (singleResult.rows.length === 0) {
          return res.status(404).json({ success: false, error: 'Item not found' });
        }
        return res.status(200).json({
          success: true,
          data: mapItemForViewer(singleResult.rows[0], viewer, approvedClaimItemIds),
        });
      }

      const status = params.get('status') || 'active';
      const category = params.get('category');
      const zone = params.get('zone');
      const custody = params.get('custody');
      const finderId = params.get('finderId');
      const listingType = params.get('listingType');
      const search = params.get('search');
      const sortBy = SORT_COLUMNS[params.get('sortBy')] || 'reported_at';
      const sortOrder = String(params.get('sortOrder') || 'desc').toUpperCase() === 'ASC' ? 'ASC' : 'DESC';
      const { limit, offset } = parsePagination(params, 100, 1000);

      const conditions = [];
      const queryParams = [];
      let paramIndex = 1;

      if (status !== 'all') {
        conditions.push(`status = $${paramIndex}`);
        queryParams.push(status);
        paramIndex++;
      }
      if (category) {
        conditions.push(`category = $${paramIndex}`);
        queryParams.push(category);
        paramIndex++;
      }
      if (zone) {
        conditions.push(`zone = $${paramIndex}`);
        queryParams.push(zone);
        paramIndex++;
      }
      if (custody) {
        conditions.push(`custody_status = $${paramIndex}`);
        queryParams.push(custody);
        paramIndex++;
      }
      if (finderId) {
        conditions.push(`finder_id = $${paramIndex}`);
        queryParams.push(finderId);
        paramIndex++;
      }
      if (listingType && ['found', 'lost'].includes(listingType)) {
        conditions.push(`COALESCE(listing_type, 'found') = $${paramIndex}`);
        queryParams.push(listingType);
        paramIndex++;
      }
      if (search) {
        conditions.push(
          `(LOWER(id) LIKE $${paramIndex} OR LOWER(title) LIKE $${paramIndex} OR LOWER(description) LIKE $${paramIndex} OR LOWER(zone) LIKE $${paramIndex} OR LOWER(location_detail) LIKE $${paramIndex})`
        );
        queryParams.push(`%${search.trim().toLowerCase()}%`);
        paramIndex++;
      }

      const whereClause = conditions.length > 0 ? ' WHERE ' + conditions.join(' AND ') : '';
      const countQuery = `SELECT COUNT(*)::int AS total FROM items${whereClause}`;
      const dataQuery = `SELECT * FROM items${whereClause} ORDER BY ${sortBy} ${sortOrder} LIMIT $${paramIndex} OFFSET $${paramIndex + 1}`;

      const [countResult, result] = await Promise.all([
        db.query(countQuery, queryParams),
        db.query(dataQuery, [...queryParams, limit, offset]),
      ]);

      return res.status(200).json({
        success: true,
        data: result.rows.map((row) => mapItemForViewer(row, viewer, approvedClaimItemIds)),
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

      const {
        title,
        category,
        description,
        zone,
        locationDetail,
        dateFound,
        custodyStatus = 'Held by Finder',
        listingType = 'found',
        secretQuestion = '',
        secretAnswer = '',
        handoverNote,
        privatePhoto = '',
      } = body;

      const normalizedListingType = listingType === 'lost' ? 'lost' : 'found';
      const effectiveCustody =
        normalizedListingType === 'lost' ? 'Lost Item Alert' : custodyStatus || 'Held by Finder';

      if (!title || String(title).trim().length < 3) {
        return res.status(400).json({
          success: false,
          error: 'Item title must be at least 3 characters',
        });
      }
      if (!category) {
        return res.status(400).json({
          success: false,
          error: 'Category is required',
        });
      }
      if (!zone) {
        return res.status(400).json({
          success: false,
          error: 'Zone is required',
        });
      }
      if (!description || String(description).trim().length < 10) {
        return res.status(400).json({
          success: false,
          error: 'Description must be at least 10 characters',
        });
      }
      if (normalizedListingType === 'found') {
        if (!secretQuestion || String(secretQuestion).trim().length < 5) {
          return res.status(400).json({
            success: false,
            error: 'Secret question must be at least 5 characters',
          });
        }
        if (!secretAnswer || !String(secretAnswer).trim()) {
          return res.status(400).json({
            success: false,
            error: 'Secret answer is required',
          });
        }
      }

      const now = new Date().toISOString();
      const id = generateId('ITM');
      const normalizedDateFound = dateFound || now.slice(0, 10);
      const finderId = authUser.id;
      const actualFinderName = authUser.name || 'Student';

      const insertQuery = `
        INSERT INTO items (
          id, title, category, description, zone, location_detail, date_found,
          reported_at, custody_status, status, listing_type, finder_id, finder_name, secret_question,
          secret_answer, handover_note, private_photo, recovered_at
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18)
        RETURNING *
      `;

      const values = [
        id,
        String(title).trim(),
        category,
        String(description).trim(),
        zone,
        locationDetail || '',
        normalizedDateFound,
        now,
        effectiveCustody,
        'active',
        normalizedListingType,
        finderId,
        actualFinderName,
        String(secretQuestion || '').trim(),
        String(secretAnswer || '').trim(),
        handoverNote || '',
        privatePhoto || '',
        null,
      ];

      const result = await db.query(insertQuery, values);
      const created = mapItem(result.rows[0]);

      const notifQueries = [
        db.query(
          'INSERT INTO notifications (id, type, message, timestamp, read, target_view, target_id, audience_user_id) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)',
          [
            generateId('NTF'),
            normalizedListingType === 'lost' ? 'Lost Alert Posted' : 'Report Submitted',
            normalizedListingType === 'lost'
              ? `Lost item alert "${created.title}" (${created.id}) is now active on the campus noticeboard.`
              : `Found item "${created.title}" (${created.id}) is now live on the campus noticeboard.`,
            now,
            false,
            'my-reports',
            created.id,
            finderId,
          ]
        ),
      ];

      if (normalizedListingType === 'found') {
        const lostMatches = await db.query(
          `SELECT id, finder_id, title FROM items
           WHERE status = 'active' AND listing_type = 'lost'
             AND LOWER(category) = LOWER($1) AND LOWER(zone) = LOWER($2)
             AND finder_id <> $3`,
          [created.category, created.zone, finderId]
        );
        for (const lostItem of lostMatches.rows) {
          notifQueries.push(
            db.query(
              'INSERT INTO notifications (id, type, message, timestamp, read, target_view, target_id, audience_user_id) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)',
              [
                generateId('NTF'),
                'Potential Match Found',
                `A newly found "${created.title}" (${created.id}) in ${created.zone} matches your lost alert "${lostItem.title}".`,
                now,
                false,
                'item-detail',
                created.id,
                lostItem.finder_id,
              ]
            )
          );
        }
      } else {
        const foundMatches = await db.query(
          `SELECT id FROM items
           WHERE status = 'active' AND COALESCE(listing_type, 'found') = 'found'
             AND LOWER(category) = LOWER($1) AND LOWER(zone) = LOWER($2)`,
          [created.category, created.zone]
        );
        if (foundMatches.rows.length > 0) {
          const matchCount = foundMatches.rows.length;
          notifQueries.push(
            db.query(
              'INSERT INTO notifications (id, type, message, timestamp, read, target_view, target_id, audience_user_id) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)',
              [
                generateId('NTF'),
                'Existing Found Items Match',
                `${matchCount} active found ${created.category} listing(s) already match ${created.zone}. Check Browse Items!`,
                now,
                false,
                'browse',
                created.id,
                finderId,
              ]
            )
          );
        }
      }

      await Promise.all(notifQueries);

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
