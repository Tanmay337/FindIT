/* ==========================================================================
   FindIt — Standalone Public Product Dashboard
   Zero-login live telemetry synced from FindIt's PostgreSQL backend
   ========================================================================== */

(function () {
  'use strict';

  const DEFAULT_API_ORIGIN = 'https://find-itt.vercel.app';
  const DEFAULT_API_URL = `${DEFAULT_API_ORIGIN}/api/traffic`;
  const THEME_STORAGE_KEY = 'findit_dashboard_theme_v1';
  const AUTO_REFRESH_MS = 60000;

  const PAGE_LABELS = {
    landing: 'Landing Page',
    home: 'Home Dashboard',
    browse: 'Browse Listings',
    report: 'Report Item',
    'item-detail': 'Item Detail',
    'my-reports': 'My Reports',
    'my-claims': 'My Claims',
    profile: 'Profile & Account',
    'mod-users': 'Moderator Directory',
    'traffic-dashboard': 'Legacy Traffic View',
    auth: 'Sign In / Sign Up',
  };

  const state = {
    data: null,
    apiUrl: resolveApiUrl(),
    viewsRange: 'all', // 'all' | '30' | '7'
    viewsMode: 'daily', // 'daily' | 'cumulative'
    pagesScope: 'all', // 'all' | 'today'
    ledgerFilter: 'all', // 'all' | 'recovered' | 'found' | 'lost'
    ledgerQuery: '',
    autoRefreshTimer: null,
    loading: false,
  };

  function resolveApiUrl() {
    const params = new URLSearchParams(window.location.search);
    const paramApi = params.get('api');
    if (paramApi && /^https?:\/\//i.test(paramApi.trim())) {
      return paramApi.trim();
    }
    if (
      window.FINDIT_DASHBOARD_CONFIG &&
      typeof window.FINDIT_DASHBOARD_CONFIG.apiUrl === 'string' &&
      window.FINDIT_DASHBOARD_CONFIG.apiUrl.trim()
    ) {
      return window.FINDIT_DASHBOARD_CONFIG.apiUrl.trim();
    }
    return DEFAULT_API_URL;
  }

  function formatNumber(val) {
    if (val === null || val === undefined || Number.isNaN(Number(val))) return '--';
    return Number(val).toLocaleString();
  }

  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatShortDate(isoOrYmd) {
    if (!isoOrYmd) return '--';
    const d = /^\d{4}-\d{2}-\d{2}$/.test(isoOrYmd)
      ? new Date(`${isoOrYmd}T00:00:00`)
      : new Date(isoOrYmd);
    if (Number.isNaN(d.getTime())) return String(isoOrYmd);
    return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
  }

  function formatAxisDate(ymd) {
    if (!ymd) return '';
    const d = new Date(`${ymd}T00:00:00`);
    if (Number.isNaN(d.getTime())) return ymd;
    return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
  }

  function formatDurationHours(hours) {
    if (hours === null || hours === undefined || Number.isNaN(Number(hours))) return 'No data yet';
    const h = Number(hours);
    if (h < 1) return `${Math.max(1, Math.round(h * 60))} min`;
    if (h < 48) return `${h.toFixed(1)} hrs`;
    return `${(h / 24).toFixed(1)} days`;
  }

  function formatPageName(raw) {
    const key = String(raw || '').trim();
    if (!key) return 'Unknown';
    if (PAGE_LABELS[key]) return PAGE_LABELS[key];
    return key
      .replace(/[-_]+/g, ' ')
      .replace(/\b\w/g, (c) => c.toUpperCase());
  }

  function setText(id, text) {
    const el = document.getElementById(id);
    if (el) el.textContent = text;
  }

  // Fill missing calendar days between startDate and today so the timeline is continuous
  function buildContinuousDailySeries(rows, valueKeys) {
    if (!Array.isArray(rows) || rows.length === 0) return [];
    const byDate = new Map();
    for (const row of rows) {
      if (row && row.date) byDate.set(row.date, row);
    }

    const sortedDates = Array.from(byDate.keys()).sort();
    const start = new Date(`${sortedDates[0]}T00:00:00`);
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const end = new Date(
      Math.max(today.getTime(), new Date(`${sortedDates[sortedDates.length - 1]}T00:00:00`).getTime())
    );

    const result = [];
    const cursor = new Date(start.getTime());
    let guard = 0;
    while (cursor <= end && guard < 1500) {
      guard += 1;
      const y = cursor.getFullYear();
      const m = String(cursor.getMonth() + 1).padStart(2, '0');
      const d = String(cursor.getDate()).padStart(2, '0');
      const key = `${y}-${m}-${d}`;
      const existing = byDate.get(key);
      const entry = { date: key };
      for (const k of valueKeys) {
        entry[k] = existing ? Number(existing[k]) || 0 : 0;
      }
      result.push(entry);
      cursor.setDate(cursor.getDate() + 1);
    }
    return result;
  }

  // =========================================================================
  // Theme Handling
  // =========================================================================
  function initTheme() {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    const prefersDark =
      window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    const theme = saved || (prefersDark ? 'dark' : 'light');
    applyTheme(theme);
  }

  function applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem(THEME_STORAGE_KEY, theme);
    const moon = document.getElementById('theme-icon-moon');
    const sun = document.getElementById('theme-icon-sun');
    if (moon && sun) {
      moon.hidden = theme === 'dark';
      sun.hidden = theme !== 'dark';
    }
  }

  // =========================================================================
  // Tooltip Helpers
  // =========================================================================
  const tooltipEl = document.getElementById('chart-tooltip');

  function showTooltip(evt, html) {
    if (!tooltipEl) return;
    tooltipEl.innerHTML = html;
    tooltipEl.hidden = false;
    positionTooltip(evt);
  }

  function positionTooltip(evt) {
    if (!tooltipEl || tooltipEl.hidden) return;
    const pad = 14;
    const rect = tooltipEl.getBoundingClientRect();
    let x = evt.clientX + pad;
    let y = evt.clientY - rect.height - 10;
    if (x + rect.width > window.innerWidth - 10) {
      x = evt.clientX - rect.width - pad;
    }
    if (y < 10) {
      y = evt.clientY + pad;
    }
    tooltipEl.style.left = `${Math.max(8, x)}px`;
    tooltipEl.style.top = `${Math.max(8, y)}px`;
  }

  function hideTooltip() {
    if (tooltipEl) tooltipEl.hidden = true;
  }

  // =========================================================================
  // Data Fetching
  // =========================================================================
  async function fetchDashboardData() {
    if (state.loading) return;
    state.loading = true;
    const refreshBtn = document.getElementById('btn-refresh');
    if (refreshBtn) refreshBtn.classList.add('is-loading');

    const errorBanner = document.getElementById('error-banner');
    const livePill = document.getElementById('live-status-pill');

    try {
      const url = `${state.apiUrl}${state.apiUrl.includes('?') ? '&' : '?'}_t=${Date.now()}`;
      const res = await fetch(url, {
        method: 'GET',
        headers: { Accept: 'application/json' },
      });

      if (!res.ok) {
        throw new Error(`HTTP ${res.status} (${res.statusText || 'Request failed'})`);
      }

      const payload = await res.json();
      if (!payload || !payload.success || !payload.data) {
        throw new Error(payload?.error || 'Unexpected response format from analytics API');
      }

      state.data = payload.data;
      if (errorBanner) errorBanner.hidden = true;
      if (livePill) livePill.classList.remove('is-offline');

      renderAll();
    } catch (err) {
      console.error('[FindIt Dashboard] Fetch failed:', err);
      if (errorBanner) {
        errorBanner.hidden = false;
        setText(
          'error-banner-detail',
          `${err.message || 'Network error'} — Source: ${state.apiUrl}`
        );
      }
      if (livePill) livePill.classList.add('is-offline');
      setText('live-status-text', 'Offline');
    } finally {
      state.loading = false;
      if (refreshBtn) refreshBtn.classList.remove('is-loading');
    }
  }

  // =========================================================================
  // Master Render
  // =========================================================================
  function renderAll() {
    const d = state.data;
    if (!d) return;

    // Header status & launch date span
    const liveVisitors = Number(d.currentVisitors) || 0;
    setText(
      'live-status-text',
      liveVisitors === 1 ? 'Live · 1 active now' : `Live · ${formatNumber(liveVisitors)} active now`
    );
    const launchLabel = d.launchDate ? formatShortDate(d.launchDate) : 'Launch';
    setText('launch-span-pill', `${launchLabel} → Today`);
    setText(
      'last-synced-time',
      new Date(d.generatedAt || Date.now()).toLocaleTimeString(undefined, {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      })
    );

    try {
      const parsed = new URL(state.apiUrl);
      setText('api-source-label', `${parsed.host}${parsed.pathname}`);
    } catch {
      setText('api-source-label', state.apiUrl);
    }

    // Hero KPIs
    setText('kpi-total-views', formatNumber(d.totalViews));
    setText('kpi-live-visitors-badge', `${formatNumber(liveVisitors)} live (5m)`);
    setText('kpi-views-today', formatNumber(d.todayViews));
    setText('kpi-views-7d', formatNumber(d.views7d));
    setText('kpi-views-30d', formatNumber(d.views30d ?? d.monthlyViews));

    setText('kpi-total-reports', formatNumber(d.totalReports));
    setText('kpi-reports-today-badge', `+${formatNumber(d.reportsToday || 0)} today`);
    setText('kpi-found-reports', formatNumber(d.foundReports));
    setText('kpi-lost-alerts', formatNumber(d.lostAlerts));
    setText('kpi-reports-7d', formatNumber(d.reports7d));

    setText('kpi-recovered-total', formatNumber(d.recoveredTotal));
    setText('kpi-recovery-rate-badge', `${Number(d.recoveryRate || 0).toFixed(1)}% rate`);
    setText('kpi-recovered-today', formatNumber(d.todayRecovered));
    setText('kpi-recovered-7d', formatNumber(d.recovered7d));
    setText('kpi-recovered-30d', formatNumber(d.recoveredMonth));

    setText('kpi-active-listings', formatNumber(d.activeListings));
    setText('kpi-active-found', formatNumber(d.activeFound));
    setText('kpi-active-lost', formatNumber(d.activeLost));

    setText('kpi-total-claims', formatNumber(d.totalClaims));
    setText('kpi-approval-rate-badge', `${Number(d.claimApprovalRate || 0).toFixed(1)}% approved`);
    setText('kpi-pending-claims', formatNumber(d.pendingClaims));
    setText('kpi-approved-claims', formatNumber(d.approvedClaims));
    setText('kpi-claims-today', formatNumber(d.todayClaims));

    const rosterTotal = Number(d.rosterTotal) || 0;
    const rosterClaimed = Number(d.rosterClaimed) || 0;
    const rosterPct = rosterTotal > 0 ? Math.round((rosterClaimed / rosterTotal) * 100) : 0;
    setText('kpi-total-users', formatNumber(d.totalUsers));
    setText('kpi-roster-pct-badge', `${rosterPct}% roster`);
    setText('kpi-roster-claimed', `${formatNumber(rosterClaimed)}/${formatNumber(rosterTotal)}`);
    setText('kpi-active-reporters', formatNumber(d.activeReporters));
    setText('kpi-new-users-7d', formatNumber(d.newUsers7d));

    renderViewsTimeline();
    renderActivityTimeline();
    renderHourlyTraffic();
    renderClaimsFunnel();
    renderBreakdownList('custody-breakdown', d.byCustody, 'custody', false);
    renderBreakdownList('zone-breakdown', d.byZone, 'zone', true);
    renderBreakdownList('category-breakdown', d.byCategory, 'category', true);
    renderTopPages();
    renderAdoptionPanel(rosterPct);
    renderRecentLedger();
  }

  // =========================================================================
  // Chart 1: Views From Launch Till Today (Interactive SVG Area/Line)
  // =========================================================================
  function renderViewsTimeline() {
    const d = state.data;
    const container = document.getElementById('views-timeline-chart');
    if (!container || !d) return;

    const fullSeries = buildContinuousDailySeries(d.dailyViews || [], ['views']);
    setText('meta-first-view', d.firstViewAt ? formatShortDate(d.firstViewAt) : 'No views yet');
    setText('meta-unique-viewers', formatNumber(d.uniqueViewersAllTime));

    if (fullSeries.length === 0) {
      setText('meta-avg-daily-views', '0');
      setText('meta-peak-day', '--');
      container.innerHTML = '<div class="chart-empty">No page views logged yet.</div>';
      return;
    }

    // Slice by range
    let series = fullSeries;
    if (state.viewsRange === '30' && fullSeries.length > 30) {
      series = fullSeries.slice(-30);
    } else if (state.viewsRange === '7' && fullSeries.length > 7) {
      series = fullSeries.slice(-7);
    }

    const totalInRange = series.reduce((sum, item) => sum + item.views, 0);
    const avgDaily = (totalInRange / series.length).toFixed(1);
    const peak = series.reduce(
      (best, cur) => (cur.views > best.views ? cur : best),
      series[0]
    );
    setText('meta-avg-daily-views', `${avgDaily}`);
    setText('meta-peak-day', `${formatAxisDate(peak.date)} (${formatNumber(peak.views)})`);

    // Compute plotted values (daily vs cumulative)
    let running = 0;
    if (state.viewsMode === 'cumulative' && series.length < fullSeries.length) {
      const priorCount = fullSeries.length - series.length;
      for (let i = 0; i < priorCount; i += 1) {
        running += fullSeries[i].views;
      }
    }

    const plotted = series.map((item) => {
      running += item.views;
      return {
        date: item.date,
        daily: item.views,
        cumulative: running,
        value: state.viewsMode === 'cumulative' ? running : item.views,
      };
    });

    const width = 960;
    const height = 250;
    const pad = { top: 20, right: 18, bottom: 34, left: 48 };
    const plotW = width - pad.left - pad.right;
    const plotH = height - pad.top - pad.bottom;

    const maxVal = Math.max(...plotted.map((p) => p.value), 1);
    const yTicks = 4;

    const xAt = (idx) =>
      plotted.length === 1
        ? pad.left + plotW / 2
        : pad.left + (idx / (plotted.length - 1)) * plotW;
    const yAt = (val) => pad.top + plotH - (val / maxVal) * plotH;

    let gridSvg = '';
    for (let i = 0; i <= yTicks; i += 1) {
      const ratio = i / yTicks;
      const val = Math.round(maxVal * (1 - ratio));
      const y = pad.top + plotH * ratio;
      gridSvg += `
        <line x1="${pad.left}" y1="${y}" x2="${width - pad.right}" y2="${y}" class="chart-grid-line" />
        <text x="${pad.left - 8}" y="${y + 4}" text-anchor="end" class="chart-axis-text">${formatNumber(val)}</text>
      `;
    }

    const points = plotted.map((p, i) => ({ x: xAt(i), y: yAt(p.value), ...p }));
    const linePath = points
      .map((pt, idx) => `${idx === 0 ? 'M' : 'L'} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`)
      .join(' ');
    const areaPath =
      points.length > 1
        ? `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${(pad.top + plotH).toFixed(1)} L ${points[0].x.toFixed(1)} ${(pad.top + plotH).toFixed(1)} Z`
        : '';

    const labelCount = Math.min(7, points.length);
    let xLabelsSvg = '';
    const usedIdx = new Set();
    for (let i = 0; i < labelCount; i += 1) {
      const idx =
        labelCount === 1
          ? 0
          : Math.round((i / (labelCount - 1)) * (points.length - 1));
      if (usedIdx.has(idx)) continue;
      usedIdx.add(idx);
      xLabelsSvg += `<text x="${points[idx].x.toFixed(1)}" y="${height - 10}" text-anchor="middle" class="chart-axis-text">${escapeHtml(formatAxisDate(points[idx].date))}</text>`;
    }

    const hitW = points.length > 1 ? Math.max(plotW / points.length, 10) : plotW;
    const dotsSvg = points
      .map(
        (pt, idx) => `
          <g class="chart-hit-target" data-views-idx="${idx}">
            <rect x="${(pt.x - hitW / 2).toFixed(1)}" y="${pad.top}" width="${hitW.toFixed(1)}" height="${plotH}" fill="transparent" />
            <circle cx="${pt.x.toFixed(1)}" cy="${pt.y.toFixed(1)}" r="${points.length <= 35 ? 3.5 : 2.2}" fill="var(--accent-crimson)" stroke="var(--bg-surface)" stroke-width="1.5" />
          </g>
        `
      )
      .join('');

    container.innerHTML = `
      <svg viewBox="0 0 ${width} ${height}" role="img" aria-label="Views from launch till today chart">
        <defs>
          <linearGradient id="viewsAreaGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="var(--accent-crimson)" stop-opacity="0.28" />
            <stop offset="100%" stop-color="var(--accent-crimson)" stop-opacity="0.02" />
          </linearGradient>
        </defs>
        ${gridSvg}
        ${areaPath ? `<path d="${areaPath}" fill="url(#viewsAreaGrad)" />` : ''}
        <path d="${linePath}" fill="none" stroke="var(--accent-crimson)" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round" />
        ${xLabelsSvg}
        ${dotsSvg}
      </svg>
    `;

    container.querySelectorAll('[data-views-idx]').forEach((el) => {
      const idx = Number(el.getAttribute('data-views-idx'));
      const pt = points[idx];
      if (!pt) return;
      el.addEventListener('mouseenter', (evt) => {
        showTooltip(
          evt,
          `<strong>${escapeHtml(formatShortDate(pt.date))}</strong><br/>Daily views: <strong>${formatNumber(pt.daily)}</strong><br/>Cumulative: <strong>${formatNumber(pt.cumulative)}</strong>`
        );
      });
      el.addEventListener('mousemove', positionTooltip);
      el.addEventListener('mouseleave', hideTooltip);
    });
  }

  // =========================================================================
  // Chart 2: Daily Reports vs Rescued Items
  // =========================================================================
  function renderActivityTimeline() {
    const d = state.data;
    const container = document.getElementById('activity-timeline-chart');
    if (!container || !d) return;

    setText('meta-avg-recovery-time', formatDurationHours(d.avgRecoveryHours));

    const series = buildContinuousDailySeries(d.dailyActivity || [], ['reported', 'recovered']);
    if (series.length === 0) {
      container.innerHTML = '<div class="chart-empty">No report or recovery history yet.</div>';
      return;
    }

    const recent = series.length > 21 ? series.slice(-21) : series;
    const width = 560;
    const height = 210;
    const pad = { top: 16, right: 12, bottom: 32, left: 36 };
    const plotW = width - pad.left - pad.right;
    const plotH = height - pad.top - pad.bottom;

    const maxVal = Math.max(
      ...recent.map((r) => Math.max(r.reported, r.recovered)),
      1
    );

    let gridSvg = '';
    for (let i = 0; i <= 3; i += 1) {
      const ratio = i / 3;
      const val = Math.round(maxVal * (1 - ratio));
      const y = pad.top + plotH * ratio;
      gridSvg += `
        <line x1="${pad.left}" y1="${y}" x2="${width - pad.right}" y2="${y}" class="chart-grid-line" />
        <text x="${pad.left - 6}" y="${y + 4}" text-anchor="end" class="chart-axis-text">${val}</text>
      `;
    }

    const slotW = plotW / recent.length;
    const barW = Math.max(4, Math.min(12, slotW * 0.34));
    const labelStep = Math.max(1, Math.ceil(recent.length / 6));

    const barsSvg = recent
      .map((item, idx) => {
        const cx = pad.left + slotW * idx + slotW / 2;
        const repH = (item.reported / maxVal) * plotH;
        const recH = (item.recovered / maxVal) * plotH;
        const showLabel = idx % labelStep === 0 || idx === recent.length - 1;

        return `
          <g class="chart-hit-target" data-act-idx="${idx}">
            <rect x="${(pad.left + slotW * idx).toFixed(1)}" y="${pad.top}" width="${slotW.toFixed(1)}" height="${plotH}" fill="transparent" />
            <rect x="${(cx - barW - 1).toFixed(1)}" y="${(pad.top + plotH - repH).toFixed(1)}" width="${barW.toFixed(1)}" height="${Math.max(repH, item.reported > 0 ? 3 : 0).toFixed(1)}" rx="2.5" fill="var(--accent-crimson)" />
            <rect x="${(cx + 1).toFixed(1)}" y="${(pad.top + plotH - recH).toFixed(1)}" width="${barW.toFixed(1)}" height="${Math.max(recH, item.recovered > 0 ? 3 : 0).toFixed(1)}" rx="2.5" fill="var(--accent-green)" />
            ${showLabel ? `<text x="${cx.toFixed(1)}" y="${height - 8}" text-anchor="middle" class="chart-axis-text">${escapeHtml(formatAxisDate(item.date))}</text>` : ''}
          </g>
        `;
      })
      .join('');

    container.innerHTML = `
      <svg viewBox="0 0 ${width} ${height}" role="img" aria-label="Reports vs rescued items chart">
        ${gridSvg}
        ${barsSvg}
      </svg>
    `;

    container.querySelectorAll('[data-act-idx]').forEach((el) => {
      const idx = Number(el.getAttribute('data-act-idx'));
      const item = recent[idx];
      if (!item) return;
      el.addEventListener('mouseenter', (evt) => {
        showTooltip(
          evt,
          `<strong>${escapeHtml(formatShortDate(item.date))}</strong><br/>Registered: <strong>${formatNumber(item.reported)}</strong><br/>Rescued: <strong>${formatNumber(item.recovered)}</strong>`
        );
      });
      el.addEventListener('mousemove', positionTooltip);
      el.addEventListener('mouseleave', hideTooltip);
    });
  }

  // =========================================================================
  // Chart 3: 24-Hour Traffic Rhythm
  // =========================================================================
  function renderHourlyTraffic() {
    const d = state.data;
    const container = document.getElementById('hourly-traffic-chart');
    if (!container || !d) return;

    const map = new Map();
    for (const row of d.hourlyTraffic || []) {
      map.set(Number(row.hour), Number(row.views) || 0);
    }

    const hours = Array.from({ length: 24 }, (_, h) => ({
      hour: h,
      label: `${String(h).padStart(2, '0')}:00`,
      views: map.get(h) || 0,
    }));

    const total24h = hours.reduce((s, h) => s + h.views, 0);
    if (total24h === 0) {
      setText('meta-peak-hour', '--');
      container.innerHTML = '<div class="chart-empty">No traffic logged in the last 24 hours.</div>';
      return;
    }

    const peak = hours.reduce((best, cur) => (cur.views > best.views ? cur : best), hours[0]);
    setText('meta-peak-hour', `${peak.label} (${formatNumber(peak.views)})`);

    const width = 560;
    const height = 210;
    const pad = { top: 16, right: 12, bottom: 32, left: 36 };
    const plotW = width - pad.left - pad.right;
    const plotH = height - pad.top - pad.bottom;
    const maxVal = Math.max(peak.views, 1);

    let gridSvg = '';
    for (let i = 0; i <= 3; i += 1) {
      const ratio = i / 3;
      const val = Math.round(maxVal * (1 - ratio));
      const y = pad.top + plotH * ratio;
      gridSvg += `
        <line x1="${pad.left}" y1="${y}" x2="${width - pad.right}" y2="${y}" class="chart-grid-line" />
        <text x="${pad.left - 6}" y="${y + 4}" text-anchor="end" class="chart-axis-text">${val}</text>
      `;
    }

    const slotW = plotW / 24;
    const barW = Math.max(6, slotW * 0.65);

    const barsSvg = hours
      .map((entry, idx) => {
        const x = pad.left + slotW * idx + (slotW - barW) / 2;
        const barH = (entry.views / maxVal) * plotH;
        const isPeak = entry.hour === peak.hour && entry.views > 0;
        const showLabel = idx % 4 === 0 || idx === 23;
        return `
          <g class="chart-hit-target" data-hour-idx="${idx}">
            <rect x="${(pad.left + slotW * idx).toFixed(1)}" y="${pad.top}" width="${slotW.toFixed(1)}" height="${plotH}" fill="transparent" />
            <rect x="${x.toFixed(1)}" y="${(pad.top + plotH - barH).toFixed(1)}" width="${barW.toFixed(1)}" height="${Math.max(barH, entry.views > 0 ? 3 : 0).toFixed(1)}" rx="3" fill="${isPeak ? 'var(--accent-crimson)' : 'var(--accent-gold)'}" opacity="${entry.views > 0 ? 0.92 : 0.25}" />
            ${showLabel ? `<text x="${(x + barW / 2).toFixed(1)}" y="${height - 8}" text-anchor="middle" class="chart-axis-text">${String(entry.hour).padStart(2, '0')}h</text>` : ''}
          </g>
        `;
      })
      .join('');

    container.innerHTML = `
      <svg viewBox="0 0 ${width} ${height}" role="img" aria-label="24 hour traffic distribution">
        ${gridSvg}
        ${barsSvg}
      </svg>
    `;

    container.querySelectorAll('[data-hour-idx]').forEach((el) => {
      const idx = Number(el.getAttribute('data-hour-idx'));
      const entry = hours[idx];
      if (!entry) return;
      el.addEventListener('mouseenter', (evt) => {
        showTooltip(
          evt,
          `<strong>${entry.label} – ${String((entry.hour + 1) % 24).padStart(2, '0')}:00</strong><br/>Views: <strong>${formatNumber(entry.views)}</strong>`
        );
      });
      el.addEventListener('mousemove', positionTooltip);
      el.addEventListener('mouseleave', hideTooltip);
    });
  }

  // =========================================================================
  // Claims Funnel
  // =========================================================================
  function renderClaimsFunnel() {
    const d = state.data;
    if (!d) return;

    const total = Number(d.totalClaims) || 0;
    const approved = Number(d.approvedClaims) || 0;
    const pending = Number(d.pendingClaims) || 0;
    const rejected = Number(d.rejectedClaims) || 0;

    setText('funnel-approved', formatNumber(approved));
    setText('funnel-pending', formatNumber(pending));
    setText('funnel-rejected', formatNumber(rejected));
    setText('funnel-claimants', formatNumber(d.activeClaimants));

    const wrap = document.getElementById('claims-stacked-bar');
    if (!wrap) return;
    if (total === 0) {
      wrap.innerHTML = '<div class="stacked-bar-empty">No claims submitted yet.</div>';
      return;
    }

    const appPct = (approved / total) * 100;
    const penPct = (pending / total) * 100;
    const rejPct = (rejected / total) * 100;

    wrap.innerHTML = `
      <div class="stacked-bar" title="Approved: ${approved} · Pending: ${pending} · Rejected: ${rejected}">
        ${approved > 0 ? `<div class="stacked-seg seg-approved" style="width:${appPct.toFixed(1)}%"></div>` : ''}
        ${pending > 0 ? `<div class="stacked-seg seg-pending" style="width:${penPct.toFixed(1)}%"></div>` : ''}
        ${rejected > 0 ? `<div class="stacked-seg seg-rejected" style="width:${rejPct.toFixed(1)}%"></div>` : ''}
      </div>
    `;
  }

  // =========================================================================
  // Horizontal Breakdown Lists (Custody, Zones, Categories)
  // =========================================================================
  function renderBreakdownList(containerId, rows, labelKey, showSplit) {
    const el = document.getElementById(containerId);
    if (!el) return;
    if (!Array.isArray(rows) || rows.length === 0) {
      el.innerHTML = '<div class="chart-empty">No data recorded yet.</div>';
      return;
    }

    const maxTotal = Math.max(...rows.map((r) => Number(r.total) || 0), 1);
    el.innerHTML = rows
      .map((row) => {
        const total = Number(row.total) || 0;
        const pct = Math.max(4, Math.round((total / maxTotal) * 100));
        if (showSplit) {
          const rec = Number(row.recovered) || 0;
          const act = Number(row.active) || 0;
          const recW = total > 0 ? Math.round((rec / maxTotal) * 100) : 0;
          const actW = total > 0 ? Math.round((act / maxTotal) * 100) : 0;
          return `
            <div class="bar-row">
              <div class="bar-row-head">
                <span class="bar-row-name">${escapeHtml(row[labelKey])}</span>
                <span class="bar-row-meta"><strong>${formatNumber(total)}</strong> total &middot; ${formatNumber(rec)} rescued &middot; ${formatNumber(act)} open</span>
              </div>
              <div class="bar-track" title="${escapeHtml(row[labelKey])}: ${rec} rescued, ${act} active">
                ${rec > 0 ? `<div class="bar-fill-rescued" style="width:${Math.max(2, recW)}%"></div>` : ''}
                ${act > 0 ? `<div class="bar-fill-active" style="width:${Math.max(2, actW)}%"></div>` : ''}
              </div>
            </div>
          `;
        }
        return `
          <div class="bar-row">
            <div class="bar-row-head">
              <span class="bar-row-name">${escapeHtml(row[labelKey])}</span>
              <span class="bar-row-meta"><strong>${formatNumber(total)}</strong> items</span>
            </div>
            <div class="bar-track">
              <div class="bar-fill-primary" style="width:${pct}%"></div>
            </div>
          </div>
        `;
      })
      .join('');
  }

  // =========================================================================
  // Top Pages Table
  // =========================================================================
  function renderTopPages() {
    const d = state.data;
    const tbody = document.getElementById('top-pages-body');
    if (!tbody || !d) return;

    const list =
      state.pagesScope === 'today'
        ? d.topPagesToday || d.topPages || []
        : d.topPagesAllTime || d.topPages || [];
    const denom =
      state.pagesScope === 'today'
        ? Number(d.todayViews) || 0
        : Number(d.totalViews) || 0;

    if (!list.length) {
      tbody.innerHTML = `<tr><td colspan="3" class="empty-cell">No page views logged ${state.pagesScope === 'today' ? 'today' : 'yet'}.</td></tr>`;
      return;
    }

    tbody.innerHTML = list
      .map((row) => {
        const views = Number(row.views) || 0;
        const pct = denom > 0 ? (views / denom) * 100 : 0;
        return `
          <tr>
            <td><strong>${escapeHtml(formatPageName(row.page))}</strong></td>
            <td class="num-col">${formatNumber(views)}</td>
            <td class="share-col">
              <div class="share-bar-cell">
                <div class="share-mini-track">
                  <div class="share-mini-fill" style="width:${Math.min(100, pct).toFixed(1)}%"></div>
                </div>
                <span>${pct.toFixed(1)}%</span>
              </div>
            </td>
          </tr>
        `;
      })
      .join('');
  }

  // =========================================================================
  // Community & Roster Adoption Ring
  // =========================================================================
  function renderAdoptionPanel(rosterPct) {
    const d = state.data;
    if (!d) return;

    const circumference = 2 * Math.PI * 48; // 301.59
    const circle = document.getElementById('adoption-ring-circle');
    if (circle) {
      const clamped = Math.max(0, Math.min(100, rosterPct));
      circle.style.strokeDashoffset = (circumference * (1 - clamped / 100)).toFixed(2);
    }

    setText('adoption-ring-pct', `${rosterPct}%`);
    setText(
      'adoption-roster-fraction',
      `${formatNumber(d.rosterClaimed)} / ${formatNumber(d.rosterTotal)}`
    );
    setText('adoption-total-users', formatNumber(d.totalUsers));
    setText('adoption-signed-viewers', formatNumber(d.uniqueSignedInViewers));
    setText('adoption-reporters', formatNumber(d.activeReporters));
    setText('adoption-claimants', formatNumber(d.activeClaimants));
  }

  // =========================================================================
  // Recent Public Reports & Recoveries Ledger
  // =========================================================================
  function renderRecentLedger() {
    const d = state.data;
    const tbody = document.getElementById('recent-items-body');
    if (!tbody || !d) return;

    const all = Array.isArray(d.recentItems) ? d.recentItems : [];
    const q = state.ledgerQuery.trim().toLowerCase();

    const filtered = all.filter((item) => {
      if (state.ledgerFilter === 'recovered' && item.status !== 'recovered') return false;
      if (
        state.ledgerFilter === 'found' &&
        !(item.status === 'active' && item.listingType !== 'lost')
      ) {
        return false;
      }
      if (
        state.ledgerFilter === 'lost' &&
        !(item.status === 'active' && item.listingType === 'lost')
      ) {
        return false;
      }
      if (q) {
        const hay = `${item.title || ''} ${item.category || ''} ${item.zone || ''} ${item.custodyStatus || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (filtered.length === 0) {
      tbody.innerHTML =
        '<tr><td colspan="7" class="empty-cell">No matching campus reports found.</td></tr>';
      return;
    }

    tbody.innerHTML = filtered
      .map((item) => {
        const isLost = item.listingType === 'lost';
        const isRescued = item.status === 'recovered';
        const typeBadge = isLost
          ? '<span class="status-tag tag-lost">Lost Alert</span>'
          : '<span class="status-tag tag-found">Found Item</span>';
        const statusBadge = isRescued
          ? '<span class="status-tag tag-rescued">Rescued</span>'
          : '<span class="status-tag tag-active">Active</span>';

        return `
          <tr>
            <td><strong>${escapeHtml(item.title || 'Untitled Item')}</strong></td>
            <td>${typeBadge}</td>
            <td>${escapeHtml(item.category || '--')}</td>
            <td>${escapeHtml(item.zone || '--')}</td>
            <td>${escapeHtml(item.custodyStatus || '--')}</td>
            <td>${statusBadge}</td>
            <td>${escapeHtml(formatShortDate(isRescued && item.recoveredAt ? item.recoveredAt : item.reportedAt))}</td>
          </tr>
        `;
      })
      .join('');
  }

  // =========================================================================
  // Export Helpers (JSON & CSV)
  // =========================================================================
  function downloadFile(filename, content, mimeType) {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function exportJsonSnapshot() {
    if (!state.data) return;
    const stamp = new Date().toISOString().slice(0, 10);
    downloadFile(
      `findit-product-analytics-${stamp}.json`,
      JSON.stringify(state.data, null, 2),
      'application/json'
    );
  }

  function exportCsvSnapshot() {
    const d = state.data;
    if (!d) return;
    const stamp = new Date().toISOString().slice(0, 10);
    const lines = [
      'Section,Metric,Value',
      `Summary,Launch Date,${d.launchDate || ''}`,
      `Summary,All-Time Views,${d.totalViews || 0}`,
      `Summary,Today Views,${d.todayViews || 0}`,
      `Summary,7-Day Views,${d.views7d || 0}`,
      `Summary,30-Day Views,${d.views30d || 0}`,
      `Summary,Total Complaints & Reports,${d.totalReports || 0}`,
      `Summary,Found Reports,${d.foundReports || 0}`,
      `Summary,Lost Alerts,${d.lostAlerts || 0}`,
      `Summary,Active Listings,${d.activeListings || 0}`,
      `Summary,Items Rescued,${d.recoveredTotal || 0}`,
      `Summary,Recovery Rate %,${d.recoveryRate || 0}`,
      `Summary,Total Claims,${d.totalClaims || 0}`,
      `Summary,Approved Claims,${d.approvedClaims || 0}`,
      `Summary,Pending Claims,${d.pendingClaims || 0}`,
      `Summary,Registered Users,${d.totalUsers || 0}`,
      `Summary,Roster Claimed,${d.rosterClaimed || 0}/${d.rosterTotal || 0}`,
      '',
      'Daily Views,Date,Views',
      ...(d.dailyViews || []).map((r) => `Daily Views,${r.date},${r.views}`),
    ];
    downloadFile(`findit-product-analytics-${stamp}.csv`, lines.join('\n'), 'text/csv;charset=utf-8');
  }

  // =========================================================================
  // Event Binding & Auto-Refresh
  // =========================================================================
  function startAutoRefresh() {
    stopAutoRefresh();
    state.autoRefreshTimer = setInterval(fetchDashboardData, AUTO_REFRESH_MS);
  }

  function stopAutoRefresh() {
    if (state.autoRefreshTimer) {
      clearInterval(state.autoRefreshTimer);
      state.autoRefreshTimer = null;
    }
  }

  function bindEvents() {
    const refreshBtn = document.getElementById('btn-refresh');
    if (refreshBtn) refreshBtn.addEventListener('click', fetchDashboardData);

    const retryBtn = document.getElementById('btn-retry');
    if (retryBtn) retryBtn.addEventListener('click', fetchDashboardData);

    const autoToggle = document.getElementById('auto-refresh-toggle');
    if (autoToggle) {
      autoToggle.addEventListener('change', () => {
        if (autoToggle.checked) startAutoRefresh();
        else stopAutoRefresh();
      });
    }

    const themeBtn = document.getElementById('btn-theme-toggle');
    if (themeBtn) {
      themeBtn.addEventListener('click', () => {
        const current = document.documentElement.getAttribute('data-theme');
        applyTheme(current === 'dark' ? 'light' : 'dark');
      });
    }

    const csvBtn = document.getElementById('btn-export-csv');
    if (csvBtn) csvBtn.addEventListener('click', exportCsvSnapshot);

    const jsonBtn = document.getElementById('btn-export-json');
    if (jsonBtn) jsonBtn.addEventListener('click', exportJsonSnapshot);

    // Views range buttons
    document.querySelectorAll('[data-views-range]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.viewsRange = btn.getAttribute('data-views-range') || 'all';
        document.querySelectorAll('[data-views-range]').forEach((b) =>
          b.classList.toggle('is-active', b === btn)
        );
        renderViewsTimeline();
      });
    });

    // Views mode buttons
    document.querySelectorAll('[data-views-mode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.viewsMode = btn.getAttribute('data-views-mode') || 'daily';
        document.querySelectorAll('[data-views-mode]').forEach((b) =>
          b.classList.toggle('is-active', b === btn)
        );
        renderViewsTimeline();
      });
    });

    // Top pages scope
    document.querySelectorAll('[data-pages-scope]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.pagesScope = btn.getAttribute('data-pages-scope') || 'all';
        document.querySelectorAll('[data-pages-scope]').forEach((b) =>
          b.classList.toggle('is-active', b === btn)
        );
        renderTopPages();
      });
    });

    // Ledger filter
    document.querySelectorAll('[data-ledger-filter]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.ledgerFilter = btn.getAttribute('data-ledger-filter') || 'all';
        document.querySelectorAll('[data-ledger-filter]').forEach((b) =>
          b.classList.toggle('is-active', b === btn)
        );
        renderRecentLedger();
      });
    });

    const ledgerSearch = document.getElementById('ledger-search');
    if (ledgerSearch) {
      ledgerSearch.addEventListener('input', (evt) => {
        state.ledgerQuery = evt.target.value || '';
        renderRecentLedger();
      });
    }
  }

  // Boot
  initTheme();
  bindEvents();
  fetchDashboardData();
  startAutoRefresh();
})();
