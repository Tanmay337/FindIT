/**
 * FindIT API - Users Routes
 * GET /api/users - List users
 * POST /api/users - Create new user
 */

const db = require('../../lib/db');

const generateId = (prefix) => `${prefix}-${Date.now()}-${Math.floor(Math.random() * 10000)}`;

module.exports = async function(req, res) {
  try {
    if (req.method === 'GET') {
      const url = new URL(req.url, `http://${req.headers.host}`);
      const params = url.searchParams;

      const search = params.get('search');
      const department = params.get('department');
      const limit = parseInt(params.get('limit')) || 50;
      const offset = parseInt(params.get('offset')) || 0;

      let query = 'SELECT id, name, short_name, initials, student_id, department, email, created_at FROM users';
      let conditions = [];
      let queryParams = [];
      let paramIndex = 1;

      if (search) {
        conditions.push(`LOWER(name) LIKE $${paramIndex} OR LOWER(student_id) LIKE $${paramIndex}`);
        queryParams.push(`%${search.toLowerCase()}%`);
        paramIndex++;
      }
      if (department) {
        conditions.push(`department = $${paramIndex}`);
        queryParams.push(department);
        paramIndex++;
      }

      if (conditions.length > 0) {
        query += ' WHERE ' + conditions.join(' AND ');
      }

      query += ` LIMIT $${paramIndex}`;
      queryParams.push(limit);
      paramIndex++;
      query += ` OFFSET $${paramIndex}`;
      queryParams.push(offset);

      const result = await db.query(query, queryParams);

      res.status(200).json({
        success: true,
        data: result.rows
      });
    } else if (req.method === 'POST') {
      const body = req.body;

      const { name, shortName, initials, studentId, department, email } = body;
      const now = new Date().toISOString();

      if (!name || !studentId) {
        return res.status(400).json({
          success: false,
          error: 'Name and studentId are required'
        });
      }

      // Check if studentId exists
      const existingResult = await db.query('SELECT id FROM users WHERE student_id = $1', [studentId]);
      if (existingResult.rows.length > 0) {
        return res.status(409).json({
          success: false,
          error: 'User with this studentId already exists'
        });
      }

      const id = generateId('USR');
      const insertQuery = `
        INSERT INTO users (id, name, short_name, initials, student_id, department, email, created_at)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
        RETURNING id, name, short_name, initials, student_id, department, email, created_at
      `;

      const values = [id, name, shortName || name.split(' ')[0], initials, studentId, department || '', email || '', now];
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
    console.error('Error in users API:', error);
    res.status(500).json({
      success: false,
      error: 'Internal server error'
    });
  }
};