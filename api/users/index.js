/**
 * FindIT API - Users Routes
 * GET /api/users - List users or fetch single user by ?id=
 * POST /api/users - Create new user
 */

const db = require('../../lib/db');
const {
  handlePreflight,
  getRequestUrl,
  parseBody,
  generateId,
  parsePagination,
  mapUser,
  mapUserForViewer,
  hashPassword,
  computeInitials,
  getAuthenticatedUser,
  isListingModerator,
  requireListingModerator,
  sendError,
} = require('../../lib/api-utils');

module.exports = async function (req, res) {
  if (handlePreflight(req, res)) return;

  try {
    if (req.method === 'GET') {
      const url = getRequestUrl(req);
      const params = url.searchParams;
      const viewer = await getAuthenticatedUser(req, db);

      const singleId = params.get('id');
      if (singleId) {
        const singleResult = await db.query(
          'SELECT id, name, short_name, initials, student_id, department, email, created_at FROM users WHERE id = $1',
          [singleId]
        );
        if (singleResult.rows.length === 0) {
          return res.status(404).json({ success: false, error: 'User not found' });
        }
        return res.status(200).json({
          success: true,
          data: {
            user: mapUserForViewer(singleResult.rows[0], viewer),
          },
        });
      }

      const search = params.get('search');
      const department = params.get('department');
      const isModeratorView = params.get('moderator') === 'true';

      if (isModeratorView) {
        const moderator = await requireListingModerator(req, db);
        if (!moderator) {
          return res.status(403).json({
            success: false,
            error: 'Only the mod account can view the full users directory.',
          });
        }

        const modConditions = [];
        const modParams = [];
        let modParamIndex = 1;

        if (search) {
          modConditions.push(
            `(LOWER(u.name) LIKE $${modParamIndex} OR LOWER(u.student_id) LIKE $${modParamIndex} OR LOWER(COALESCE(u.email, '')) LIKE $${modParamIndex} OR LOWER(COALESCE(u.department, '')) LIKE $${modParamIndex})`
          );
          modParams.push(`%${search.toLowerCase()}%`);
          modParamIndex++;
        }
        if (department) {
          modConditions.push(`u.department = $${modParamIndex}`);
          modParams.push(department);
          modParamIndex++;
        }

        const { limit: modLimit, offset: modOffset } = parsePagination(params, 500, 500);
        let modQuery = `
          SELECT u.id, u.name, u.short_name, u.initials, u.student_id, u.department, u.email, u.created_at,
                 COALESCE(i.reports_count, 0)::int AS reports_count,
                 COALESCE(i.recovered_count, 0)::int AS recovered_count,
                 COALESCE(c.claims_count, 0)::int AS claims_count
          FROM users u
          LEFT JOIN (
            SELECT finder_id,
                   COUNT(*)::int AS reports_count,
                   COUNT(*) FILTER (WHERE status = 'recovered')::int AS recovered_count
            FROM items
            GROUP BY finder_id
          ) i ON i.finder_id = u.id
          LEFT JOIN (
            SELECT claimant_id,
                   COUNT(*)::int AS claims_count
            FROM claims
            GROUP BY claimant_id
          ) c ON c.claimant_id = u.id
        `;
        if (modConditions.length > 0) {
          modQuery += ' WHERE ' + modConditions.join(' AND ');
        }
        modQuery += ` ORDER BY u.created_at DESC, u.id ASC LIMIT $${modParamIndex}`;
        modParams.push(modLimit);
        modParamIndex++;
        modQuery += ` OFFSET $${modParamIndex}`;
        modParams.push(modOffset);

        const modResult = await db.query(modQuery, modParams);
        return res.status(200).json({
          success: true,
          data: modResult.rows.map((row) => ({
            ...mapUser(row),
            reportsCount: row.reports_count || 0,
            recoveredCount: row.recovered_count || 0,
            claimsCount: row.claims_count || 0,
            isModerator: isListingModerator(row),
          })),
        });
      }

      const { limit, offset } = parsePagination(params, 50, 500);

      let query =
        'SELECT id, name, short_name, initials, student_id, department, email, created_at FROM users';
      const conditions = [];
      const queryParams = [];
      let paramIndex = 1;

      if (search) {
        conditions.push(
          `(LOWER(name) LIKE $${paramIndex} OR LOWER(student_id) LIKE $${paramIndex})`
        );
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

      query += ` ORDER BY id ASC LIMIT $${paramIndex}`;
      queryParams.push(limit);
      paramIndex++;
      query += ` OFFSET $${paramIndex}`;
      queryParams.push(offset);

      const result = await db.query(query, queryParams);

      return res.status(200).json({
        success: true,
        data: result.rows.map((row) => mapUserForViewer(row, viewer)),
      });
    }

    if (req.method === 'POST') {
      const body = await parseBody(req);
      const { name, shortName, initials, studentId, department = '', email = '', password } = body;
      const now = new Date().toISOString();

      if (!name || !studentId) {
        return res.status(400).json({
          success: false,
          error: 'Name and studentId are required',
        });
      }

      const existingResult = await db.query(
        'SELECT id FROM users WHERE LOWER(student_id) = LOWER($1)',
        [studentId]
      );
      if (existingResult.rows.length > 0) {
        return res.status(409).json({
          success: false,
          error: 'User with this studentId already exists',
        });
      }

      const trimmedName = String(name).trim();
      const computedInitials = initials || computeInitials(trimmedName);
      const passwordHash = password ? hashPassword(password) : null;

      const id = generateId('USR');
      const insertQuery = `
        INSERT INTO users (id, name, short_name, initials, student_id, department, email, password_hash, created_at)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
        RETURNING id, name, short_name, initials, student_id, department, email, created_at
      `;

      const values = [
        id,
        trimmedName,
        shortName || trimmedName.split(/\s+/)[0],
        computedInitials,
        studentId,
        department,
        email,
        passwordHash,
        now,
      ];
      const result = await db.query(insertQuery, values);

      return res.status(201).json({
        success: true,
        data: mapUser(result.rows[0]),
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
