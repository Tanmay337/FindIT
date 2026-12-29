/**
 * FindIT API - Public Product Analytics & Traffic Tracking
 * GET /api/traffic  - Aggregated, PII-free product analytics from launch till today
 * POST /api/traffic - Record a page view
 */

const db = require('../../lib/db');
const {
  handlePreflight,
  parseBody,
  generateId,
  ensureExtendedSchema,
  sendError,
} = require('../../lib/api-utils');

module.exports = async function (req, res) {
  if (handlePreflight(req, res)) return;

  try {
    if (req.method === 'GET') {
      await ensureExtendedSchema(db);

      const [
        viewSummaryRes,
        launchMetaRes,
        dailyViewsRes,
        hourlyTrafficRes,
        topPagesTodayRes,
        topPagesAllTimeRes,
        itemSummaryRes,
        avgRecoveryRes,
        dailyActivityRes,
        claimSummaryRes,
        userSummaryRes,
        rosterSummaryRes,
        byCategoryRes,
        byZoneRes,
        byCustodyRes,
        recentItemsRes,
      ] = await Promise.all([
        db.query(`
          SELECT
            COUNT(*)::int AS total_views,
            COUNT(*) FILTER (WHERE DATE(timestamp) = CURRENT_DATE)::int AS today_views,
            COUNT(*) FILTER (WHERE timestamp >= NOW() - INTERVAL '7 days')::int AS views_7d,
            COUNT(*) FILTER (WHERE timestamp >= NOW() - INTERVAL '30 days')::int AS views_30d,
            COUNT(DISTINCT COALESCE(NULLIF(user_id, ''), id)) FILTER (
              WHERE timestamp > NOW() - INTERVAL '5 minutes'
            )::int AS current_visitors,
            COUNT(DISTINCT COALESCE(NULLIF(user_id, ''), id))::int AS unique_viewers_all_time,
            COUNT(DISTINCT NULLIF(user_id, ''))::int AS unique_signed_in_viewers,
            MIN(timestamp) AS first_view_at,
            MAX(timestamp) AS last_view_at
          FROM page_views
        `),
        db.query(`
          SELECT LEAST(
            COALESCE((SELECT MIN(timestamp) FROM page_views), NOW()),
            COALESCE((SELECT MIN(reported_at) FROM items), NOW()),
            COALESCE((SELECT MIN(created_at) FROM users), NOW())
          ) AS launch_date
        `),
        db.query(`
          SELECT
            TO_CHAR(DATE(timestamp), 'YYYY-MM-DD') AS date,
            COUNT(*)::int AS views
          FROM page_views
          GROUP BY DATE(timestamp)
          ORDER BY DATE(timestamp) ASC
        `),
        db.query(`
          SELECT
            EXTRACT(HOUR FROM timestamp)::int AS hour,
            COUNT(*)::int AS views
          FROM page_views
          WHERE timestamp > NOW() - INTERVAL '24 hours'
          GROUP BY hour
          ORDER BY hour ASC
        `),
        db.query(`
          SELECT page, COUNT(*)::int AS views
          FROM page_views
          WHERE DATE(timestamp) = CURRENT_DATE
          GROUP BY page
          ORDER BY views DESC
          LIMIT 8
        `),
        db.query(`
          SELECT page, COUNT(*)::int AS views
          FROM page_views
          GROUP BY page
          ORDER BY views DESC
          LIMIT 10
        `),
        db.query(`
          SELECT
            COUNT(*)::int AS total_reports,
            COUNT(*) FILTER (WHERE COALESCE(listing_type, 'found') = 'found')::int AS found_reports,
            COUNT(*) FILTER (WHERE listing_type = 'lost')::int AS lost_alerts,
            COUNT(*) FILTER (WHERE status = 'active')::int AS active_listings,
            COUNT(*) FILTER (WHERE status = 'active' AND COALESCE(listing_type, 'found') = 'found')::int AS active_found,
            COUNT(*) FILTER (WHERE status = 'active' AND listing_type = 'lost')::int AS active_lost,
            COUNT(*) FILTER (WHERE status = 'recovered')::int AS recovered_total,
            COUNT(*) FILTER (WHERE status = 'recovered' AND DATE(recovered_at) = CURRENT_DATE)::int AS recovered_today,
            COUNT(*) FILTER (WHERE status = 'recovered' AND recovered_at >= NOW() - INTERVAL '7 days')::int AS recovered_7d,
            COUNT(*) FILTER (WHERE status = 'recovered' AND recovered_at >= NOW() - INTERVAL '30 days')::int AS recovered_30d,
            COUNT(*) FILTER (WHERE DATE(reported_at) = CURRENT_DATE)::int AS reports_today,
            COUNT(*) FILTER (WHERE reported_at >= NOW() - INTERVAL '7 days')::int AS reports_7d,
            COUNT(DISTINCT NULLIF(finder_id, ''))::int AS active_reporters
          FROM items
        `),
        db.query(`
          SELECT
            ROUND(AVG(EXTRACT(EPOCH FROM (recovered_at - reported_at)) / 3600.0)::numeric, 1) AS avg_hours
          FROM items
          WHERE status = 'recovered'
            AND recovered_at IS NOT NULL
            AND reported_at IS NOT NULL
            AND recovered_at >= reported_at
        `),
        db.query(`
          WITH reported_days AS (
            SELECT DATE(reported_at) AS day, COUNT(*)::int AS reported
            FROM items
            WHERE reported_at IS NOT NULL
            GROUP BY DATE(reported_at)
          ),
          recovered_days AS (
            SELECT DATE(recovered_at) AS day, COUNT(*)::int AS recovered
            FROM items
            WHERE status = 'recovered' AND recovered_at IS NOT NULL
            GROUP BY DATE(recovered_at)
          )
          SELECT
            TO_CHAR(COALESCE(r.day, c.day), 'YYYY-MM-DD') AS date,
            COALESCE(r.reported, 0)::int AS reported,
            COALESCE(c.recovered, 0)::int AS recovered
          FROM reported_days r
          FULL OUTER JOIN recovered_days c ON r.day = c.day
          ORDER BY COALESCE(r.day, c.day) ASC
        `),
        db.query(`
          SELECT
            COUNT(*)::int AS total_claims,
            COUNT(*) FILTER (WHERE status = 'pending')::int AS pending_claims,
            COUNT(*) FILTER (WHERE status = 'approved')::int AS approved_claims,
            COUNT(*) FILTER (WHERE status = 'rejected')::int AS rejected_claims,
            COUNT(*) FILTER (WHERE DATE(created_at) = CURRENT_DATE)::int AS today_claims,
            COUNT(DISTINCT NULLIF(claimant_id, ''))::int AS active_claimants
          FROM claims
        `),
        db.query(`
          SELECT
            COUNT(*)::int AS total_users,
            COUNT(*) FILTER (WHERE created_at >= NOW() - INTERVAL '7 days')::int AS new_users_7d
          FROM users
        `),
        db.query(`
          SELECT
            COUNT(*)::int AS roster_total,
            COUNT(*) FILTER (WHERE claimed_by_user_id IS NOT NULL)::int AS roster_claimed
          FROM student_roster
        `),
        db.query(`
          SELECT
            COALESCE(NULLIF(TRIM(category), ''), 'Uncategorized') AS category,
            COUNT(*)::int AS total,
            COUNT(*) FILTER (WHERE status = 'active')::int AS active,
            COUNT(*) FILTER (WHERE status = 'recovered')::int AS recovered
          FROM items
          GROUP BY 1
          ORDER BY total DESC, category ASC
        `),
        db.query(`
          SELECT
            COALESCE(NULLIF(TRIM(zone), ''), 'Unspecified') AS zone,
            COUNT(*)::int AS total,
            COUNT(*) FILTER (WHERE status = 'active')::int AS active,
            COUNT(*) FILTER (WHERE status = 'recovered')::int AS recovered
          FROM items
          GROUP BY 1
          ORDER BY total DESC, zone ASC
        `),
        db.query(`
          SELECT
            COALESCE(NULLIF(TRIM(custody_status), ''), 'Unspecified') AS custody,
            COUNT(*)::int AS total
          FROM items
          GROUP BY 1
          ORDER BY total DESC, custody ASC
        `),
        db.query(`
          SELECT
            id,
            title,
            category,
            zone,
            custody_status,
            COALESCE(listing_type, 'found') AS listing_type,
            status,
            reported_at,
            recovered_at
          FROM items
          ORDER BY reported_at DESC NULLS LAST
          LIMIT 20
        `),
      ]);

      const v = viewSummaryRes.rows[0] || {};
      const it = itemSummaryRes.rows[0] || {};
      const cl = claimSummaryRes.rows[0] || {};
      const u = userSummaryRes.rows[0] || {};
      const r = rosterSummaryRes.rows[0] || {};

      const totalReports = it.total_reports || 0;
      const recoveredTotal = it.recovered_total || 0;
      const recoveryRate =
        totalReports > 0 ? Math.round((recoveredTotal / totalReports) * 1000) / 10 : 0;

      const decidedClaims = (cl.approved_claims || 0) + (cl.rejected_claims || 0);
      const claimApprovalRate =
        decidedClaims > 0
          ? Math.round(((cl.approved_claims || 0) / decidedClaims) * 1000) / 10
          : 0;

      const avgRecoveryHoursRaw = avgRecoveryRes.rows[0]?.avg_hours;
      const avgRecoveryHours =
        avgRecoveryHoursRaw !== null && avgRecoveryHoursRaw !== undefined
          ? Number(avgRecoveryHoursRaw)
          : null;

      res.setHeader('Cache-Control', 'no-store, max-age=0');

      return res.status(200).json({
        success: true,
        data: {
          generatedAt: new Date().toISOString(),
          launchDate: launchMetaRes.rows[0]?.launch_date
            ? new Date(launchMetaRes.rows[0].launch_date).toISOString()
            : null,
          firstViewAt: v.first_view_at ? new Date(v.first_view_at).toISOString() : null,
          lastViewAt: v.last_view_at ? new Date(v.last_view_at).toISOString() : null,

          // Views & Traffic (all-time from launch till today + rolling windows)
          totalViews: v.total_views || 0,
          todayViews: v.today_views || 0,
          views7d: v.views_7d || 0,
          views30d: v.views_30d || 0,
          monthlyViews: v.views_30d || 0, // backwards-compatible alias
          currentVisitors: v.current_visitors || 0,
          uniqueViewersAllTime: v.unique_viewers_all_time || 0,
          uniqueSignedInViewers: v.unique_signed_in_viewers || 0,
          dailyViews: dailyViewsRes.rows,
          hourlyTraffic: hourlyTrafficRes.rows,
          topPages: topPagesTodayRes.rows,
          topPagesToday: topPagesTodayRes.rows,
          topPagesAllTime: topPagesAllTimeRes.rows,

          // Complaints / Reports & Recoveries (Found & Rescued)
          totalReports,
          foundReports: it.found_reports || 0,
          lostAlerts: it.lost_alerts || 0,
          activeListings: it.active_listings || 0,
          activeFound: it.active_found || 0,
          activeLost: it.active_lost || 0,
          recoveredTotal,
          todayRecovered: it.recovered_today || 0,
          recovered7d: it.recovered_7d || 0,
          recoveredMonth: it.recovered_30d || 0,
          reportsToday: it.reports_today || 0,
          reports7d: it.reports_7d || 0,
          recoveryRate,
          avgRecoveryHours,
          dailyActivity: dailyActivityRes.rows,

          // Claims Funnel
          totalClaims: cl.total_claims || 0,
          pendingClaims: cl.pending_claims || 0,
          approvedClaims: cl.approved_claims || 0,
          rejectedClaims: cl.rejected_claims || 0,
          todayClaims: cl.today_claims || 0,
          claimApprovalRate,

          // Community & Adoption
          totalUsers: u.total_users || 0,
          newUsers7d: u.new_users_7d || 0,
          rosterTotal: r.roster_total || 0,
          rosterClaimed: r.roster_claimed || 0,
          activeReporters: it.active_reporters || 0,
          activeClaimants: cl.active_claimants || 0,

          // Breakdowns
          byCategory: byCategoryRes.rows,
          byZone: byZoneRes.rows,
          byCustody: byCustodyRes.rows,

          // Sanitized Public Recent Activity (zero PII)
          recentItems: recentItemsRes.rows.map((row) => ({
            id: row.id,
            title: row.title,
            category: row.category,
            zone: row.zone,
            custodyStatus: row.custody_status,
            listingType: row.listing_type || 'found',
            status: row.status,
            reportedAt: row.reported_at ? new Date(row.reported_at).toISOString() : null,
            recoveredAt: row.recovered_at ? new Date(row.recovered_at).toISOString() : null,
          })),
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
