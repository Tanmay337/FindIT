/**
 * FindIT API - Claims Routes
 * GET /api/claims - List claims (with optional filtering)
 * POST /api/claims - Submit a new claim
 */

const db = require('../../lib/db');

const generateId = (prefix) => `${prefix}-${Date.now()}-${Math.floor(Math.random() * 10000)}`;

module.exports = async function(req, res) {
  try {
    if (req.method === 'GET') {
      const url = new URL(req.url, `http://${req.headers.host}`);
      const params = url.searchParams;

      const status = params.get('status') || 'all';
      const itemId = params.get('itemId');
      const claimantId = params.get('claimantId');
      const sortBy = params.get('sortBy') || 'createdAt';
      const sortOrder = params.get('sortOrder') || 'desc';
      const limit = parseInt(params.get('limit')) || 100;
      const offset = parseInt(params.get('offset')) || 0;

      let query = 'SELECT * FROM claims';
      let conditions = [];
      let queryParams = [];
      let paramIndex = 1;

      if (status !== 'all') {
        conditions.push(`status = $${paramIndex}`);
        queryParams.push(status);
        paramIndex++;
      }
      if (itemId) {
        conditions.push(`item_id = $${paramIndex}`);
        queryParams.push(itemId);
        paramIndex++;
      }
      if (claimantId) {
        conditions.push(`claimant_id = $${paramIndex}`);
        queryParams.push(claimantId);
        paramIndex++;
      }

      if (conditions.length > 0) {
        query += ' WHERE ' + conditions.join(' AND ');
      }

      query += ` ORDER BY ${sortBy} ${sortOrder}`;
      query += ` LIMIT $${paramIndex}`;
      queryParams.push(limit);
      paramIndex++;
      query += ` OFFSET $${paramIndex}`;
      queryParams.push(offset);

      const result = await db.query(query, queryParams);

      res.status(200).json({
        success: true,
        data: result.rows,
        pagination: {
          total: result.rowCount,
          limit,
          offset,
          returned: result.rows.length
        }
      });
    } else if (req.method === 'POST') {
      const body = req.body;

      const { itemId, claimantId, claimantName, answer, note } = body;
      const now = new Date().toISOString();

      // Validate
      if (!itemId) {
        return res.status(400).json({
          success: false,
          error: 'Item ID is required'
        });
      }
      if (!claimantId) {
        return res.status(400).json({
          success: false,
          error: 'Claimant ID is required'
        });
      }
      if (!answer) {
        return res.status(400).json({
          success: false,
          error: 'Answer to secret question is required'
        });
      }

      // Check if item exists and is active
      const itemResult = await db.query('SELECT id, title, status, finder_id FROM items WHERE id = $1', [itemId]);

      if (itemResult.rows.length === 0) {
        return res.status(404).json({
          success: false,
          error: 'Item not found'
        });
      }

      const item = itemResult.rows[0];

      if (item.status !== 'active') {
        return res.status(400).json({
          success: false,
          error: `Cannot claim an item with status: ${item.status}`
        });
      }

      // Get claimant name
      let actualClaimantName = claimantName;
      if (!actualClaimantName) {
        const userResult = await db.query('SELECT name FROM users WHERE id = $1', [claimantId]);
        actualClaimantName = userResult.rows[0]?.name || 'Unknown';
      }

      const id = generateId('CLM');
      const insertQuery = `
        INSERT INTO claims (id, item_id, claimant_id, claimant_name, answer, note,
          status, created_at, reviewed_at, handover)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
        RETURNING *
      `;

      const values = [id, itemId, claimantId, actualClaimantName, answer, note || '',
        'pending', now, null, null];

      const result = await db.query(insertQuery, values);

      // Add notification
      await db.query(
        'INSERT INTO notifications (id, type, message, timestamp, read, target_view, target_id, audience_user_id) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)',
        [
          generateId('NTF'), 'New Ownership Claim',
          `${actualClaimantName} submitted an ownership claim for ${item.title}.`,
          now, false, 'review-claim', id, item.finder_id
        ]
      );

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
    console.error('Error in claims API:', error);
    res.status(500).json({
      success: false,
      error: 'Internal server error'
    });
  }
};