/**
 * FindIT API - Items Routes
 * GET /api/items - List items (with optional filtering)
 * POST /api/items - Create new item
 */

const db = require('../../lib/db');

const generateId = (prefix) => `${prefix}-${Date.now()}-${Math.floor(Math.random() * 10000)}`;

module.exports = async function(req, res) {
  try {
    if (req.method === 'GET') {
      // Parse query parameters for filtering
      const url = new URL(req.url, `http://${req.headers.host}`);
      const params = url.searchParams;

      const status = params.get('status') || 'active';
      const category = params.get('category');
      const zone = params.get('zone');
      const custody = params.get('custody');
      const search = params.get('search');
      const sortBy = params.get('sortBy') || 'reportedAt';
      const sortOrder = params.get('sortOrder') || 'desc';
      const limit = parseInt(params.get('limit')) || 100;
      const offset = parseInt(params.get('offset')) || 0;

      let query = 'SELECT * FROM items';
      let conditions = [];
      let queryParams = [];
      let paramIndex = 1;

      // Build WHERE clause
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
      if (search) {
        conditions.push(`LOWER(title) LIKE $${paramIndex} OR LOWER(description) LIKE $${paramIndex} OR LOWER(zone) LIKE $${paramIndex}`);
        queryParams.push(`%${search.toLowerCase()}%`);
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

      const {
        title,
        category,
        description,
        zone,
        locationDetail,
        dateFound,
        custodyStatus = 'Held by Finder',
        finderId,
        finderName,
        secretQuestion,
        secretAnswer,
        handoverNote,
        privatePhoto = ''
      } = body;

      // Validate required fields
      if (!title || title.length < 3) {
        return res.status(400).json({
          success: false,
          error: 'Item title must be at least 3 characters'
        });
      }
      if (!category) {
        return res.status(400).json({
          success: false,
          error: 'Category is required'
        });
      }
      if (!zone) {
        return res.status(400).json({
          success: false,
          error: 'Zone is required'
        });
      }
      if (!description || description.length < 10) {
        return res.status(400).json({
          success: false,
          error: 'Description must be at least 10 characters'
        });
      }
      if (!finderId) {
        return res.status(400).json({
          success: false,
          error: 'Finder ID is required'
        });
      }
      if (!secretQuestion) {
        return res.status(400).json({
          success: false,
          error: 'Secret question is required'
        });
      }
      if (!secretAnswer) {
        return res.status(400).json({
          success: false,
          error: 'Secret answer is required'
        });
      }

      const now = new Date().toISOString();
      const id = generateId('ITM');

      // Get user name if not provided
      let actualFinderName = finderName;
      if (!finderName) {
        const userResult = await db.query('SELECT name FROM users WHERE id = $1', [finderId]);
        actualFinderName = userResult.rows[0]?.name || 'Unknown';
      }

      const insertQuery = `
        INSERT INTO items (id, title, category, description, zone, location_detail, date_found,
          reported_at, custody_status, status, finder_id, finder_name, secret_question,
          secret_answer, handover_note, private_photo, recovered_at)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17)
        RETURNING *
      `;

      const values = [
        id, title, category, description, zone, locationDetail || '', dateFound,
        now, custodyStatus, 'active', finderId, actualFinderName,
        secretQuestion, secretAnswer, handoverNote || '', privatePhoto, null
      ];

      const result = await db.query(insertQuery, values);

      // Add notification for new report
      await db.query(
        'INSERT INTO notifications (id, type, message, timestamp, read, target_view, target_id, audience_user_id) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)',
        [
          generateId('NTF'), 'New Item Report',
          `${finderName || actualFinderName} reported a new found item: ${title}`,
          now, false, 'browse', id, 'ALL'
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
    console.error('Error in items API:', error);
    res.status(500).json({
      success: false,
      error: 'Internal server error'
    });
  }
};