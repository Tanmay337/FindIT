/**
 * FindIT API - Traffic Tracking
 * GET /api/traffic - Get traffic statistics
 * POST /api/traffic - Record a page view
 */

const db = require('../../lib/db');

const generateId = (prefix) => `${prefix}-${Date.now()}-${Math.floor(Math.random() * 10000)}`;

module.exports = async function(req, res) {
  try {
    if (req.method === 'GET') {
      // Get dashboard statistics
      const statsQueries = [
        // Total reports
        db.query('SELECT COUNT(*) as count FROM items WHERE status = \'active\''),
        // Active listings
        db.query('SELECT COUNT(*) as count FROM items WHERE status = \'active\' AND custody_status = \'Held by Finder\''),
        // Current visitors (last 5 minutes)
        db.query(`
          SELECT COUNT(*) as count FROM page_views
          WHERE timestamp > NOW() - INTERVAL '5 minutes'
        `),
        // Total page views today
        db.query(`
          SELECT COUNT(*) as count FROM page_views
          WHERE DATE(timestamp) = CURRENT_DATE
        `),
        // Total page views this month
        db.query(`
          SELECT COUNT(*) as count FROM page_views
          WHERE DATE_TRUNC('month', timestamp) = DATE_TRUNC('month', CURRENT_DATE)
        `),
        // Traffic by page
        db.query(`
          SELECT page, COUNT(*) as views
          FROM page_views
          WHERE DATE(timestamp) = CURRENT_DATE
          GROUP BY page
          ORDER BY views DESC
          LIMIT 5
        `),
        // Traffic by hour (last 24 hours)
        db.query(`
          SELECT EXTRACT(HOUR FROM timestamp) as hour, COUNT(*) as views
          FROM page_views
          WHERE timestamp > NOW() - INTERVAL '24 hours'
          GROUP BY hour
          ORDER BY hour
        `),
        // Claims submitted today
        db.query(`
          SELECT COUNT(*) as count FROM claims
          WHERE DATE(created_at) = CURRENT_DATE
        `),
        // Items recovered today
        db.query(`
          SELECT COUNT(*) as count FROM items
          WHERE status = 'recovered' AND DATE(recovered_at) = CURRENT_DATE
        `)
      ];

      const [
        totalReports,
        activeListings,
        currentVisitors,
        todayViews,
        monthlyViews,
        topPages,
        hourlyTraffic,
        todayClaims,
        todayRecovered
      ] = await Promise.all(statsQueries);

      res.status(200).json({
        success: true,
        data: {
          totalReports: parseInt(totalReports.rows[0].count),
          activeListings: parseInt(activeListings.rows[0].count),
          currentVisitors: parseInt(currentVisitors.rows[0].count),
          todayViews: parseInt(todayViews.rows[0].count),
          monthlyViews: parseInt(monthlyViews.rows[0].count),
          topPages: topPages.rows,
          hourlyTraffic: hourlyTraffic.rows,
          todayClaims: parseInt(todayClaims.rows[0].count),
          todayRecovered: parseInt(todayRecovered.rows[0].count)
        }
      });
    } else if (req.method === 'POST') {
      // Record a page view
      const body = req.body;
      const { page, userId } = body;

      if (!page) {
        return res.status(400).json({
          success: false,
          error: 'Page is required'
        });
      }

      const timestamp = new Date().toISOString();
      const id = generateId('PV');

      // Insert page view (ignoring any errors to not break the main app)
      try {
        await db.query(
          'INSERT INTO page_views (id, page, user_id, timestamp) VALUES ($1, $2, $3, $4)',
          [id, page, userId || null, timestamp]
        );
      } catch (e) {
        // Page view tracking is not critical, log and continue
        console.log('Page view tracking error:', e.message);
      }

      res.status(200).json({
        success: true,
        message: 'Page view recorded'
      });
    } else {
      res.status(405).json({
        success: false,
        error: 'Method not allowed'
      });
    }
  } catch (error) {
    console.error('Error in traffic API:', error);
    res.status(500).json({
      success: false,
      error: 'Internal server error'
    });
  }
};