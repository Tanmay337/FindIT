/**
 * FindIT API - Traffic Tracking
 * GET /api/traffic - Get traffic statistics
 * POST /api/traffic - Record a page view
 */

const db = require('../../lib/db');
const {
  handlePreflight,
  parseBody,
  generateId,
  sendError,
} = require('../../lib/api-utils');

module.exports = async function (req, res) {
  if (handlePreflight(req, res)) return;

  try {
    if (req.method === 'GET') {
      const [
        totalReports,
        activeListings,
        currentVisitors,
        todayViews,
        monthlyViews,
        topPages,
        hourlyTraffic,
        todayClaims,
        todayRecovered,
        recoveredMonth,
      ] = await Promise.all([
        db.query('SELECT COUNT(*)::int AS count FROM items'),
        db.query("SELECT COUNT(*)::int AS count FROM items WHERE status = 'active'"),
        db.query(`
          SELECT COUNT(DISTINCT COALESCE(NULLIF(user_id, ''), id))::int AS count
          FROM page_views
          WHERE timestamp > NOW() - INTERVAL '5 minutes'
        `),
        db.query(`
          SELECT COUNT(*)::int AS count FROM page_views
          WHERE DATE(timestamp) = CURRENT_DATE
        `),
        db.query(`
          SELECT COUNT(*)::int AS count FROM page_views
          WHERE timestamp >= NOW() - INTERVAL '30 days'
        `),
        db.query(`
          SELECT page, COUNT(*)::int AS views
          FROM page_views
          WHERE DATE(timestamp) = CURRENT_DATE
          GROUP BY page
          ORDER BY views DESC
          LIMIT 5
        `),
        db.query(`
          SELECT EXTRACT(HOUR FROM timestamp)::int AS hour, COUNT(*)::int AS views
          FROM page_views
          WHERE timestamp > NOW() - INTERVAL '24 hours'
          GROUP BY hour
          ORDER BY hour
        `),
        db.query(`
          SELECT COUNT(*)::int AS count FROM claims
          WHERE DATE(created_at) = CURRENT_DATE
        `),
        db.query(`
          SELECT COUNT(*)::int AS count FROM items
          WHERE status = 'recovered' AND DATE(recovered_at) = CURRENT_DATE
        `),
        db.query(`
          SELECT COUNT(*)::int AS count FROM items
          WHERE status = 'recovered' AND recovered_at >= NOW() - INTERVAL '30 days'
        `),
      ]);

      return res.status(200).json({
        success: true,
        data: {
          totalReports: totalReports.rows[0].count,
          activeListings: activeListings.rows[0].count,
          currentVisitors: currentVisitors.rows[0].count,
          todayViews: todayViews.rows[0].count,
          monthlyViews: monthlyViews.rows[0].count,
          topPages: topPages.rows,
          hourlyTraffic: hourlyTraffic.rows,
          todayClaims: todayClaims.rows[0].count,
          todayRecovered: todayRecovered.rows[0].count,
          recoveredMonth: recoveredMonth.rows[0].count,
        },
      });
    }

    if (req.method === 'POST') {
      const body = await parseBody(req);
      const { page, userId } = body;

      if (!page || typeof page !== 'string') {
        return res.status(400).json({
          success: false,
          error: 'Page is required',
        });
      }

      const timestamp = new Date().toISOString();
      const id = generateId('PV');

      await db.query(
        'INSERT INTO page_views (id, page, user_id, timestamp) VALUES ($1, $2, $3, $4)',
        [id, page.slice(0, 100), userId || null, timestamp]
      );

      return res.status(200).json({
        success: true,
        message: 'Page view recorded',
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
