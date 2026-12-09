/**
 * Shared HTTP, Validation, Password, and Row-Mapping Helpers for FindIT Vercel Functions
 */

const crypto = require('crypto');

class BadRequestError extends Error {
  constructor(message) {
    super(message);
    this.statusCode = 400;
  }
}

function setCors(res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-User-Id');
}

function handlePreflight(req, res) {
  setCors(res);
  if (req.method === 'OPTIONS') {
    res.status(204).end();
    return true;
  }
  return false;
}

function getRequestUrl(req) {
  const host = (req.headers && req.headers.host) || 'localhost';
  return new URL(req.url || '/', `http://${host}`);
}

/**
 * Extract dynamic `:id` from Vercel `req.query.id`, `?id=`, or URL path `/api/<resource>/<id>`.
 */
function getRouteId(req, resourceName) {
  if (req.query && req.query.id) {
    const q = Array.isArray(req.query.id) ? req.query.id[0] : req.query.id;
    if (q) return String(q);
  }
  const url = getRequestUrl(req);
  const paramId = url.searchParams.get('id');
  if (paramId) return paramId;

  const segments = url.pathname.split('/').filter(Boolean);
  const idx = segments.indexOf(resourceName);
  if (idx !== -1 && segments[idx + 1]) {
    return decodeURIComponent(segments[idx + 1]);
  }
  return null;
}

/**
 * Safely parse JSON request bodies across Vercel Functions and raw Node HTTP streams.
 */
async function parseBody(req) {
  if (req.body !== undefined && req.body !== null) {
    if (typeof req.body === 'string') {
      if (!req.body.trim()) return {};
      try {
        return JSON.parse(req.body);
      } catch {
        throw new BadRequestError('Invalid JSON request body');
      }
    }
    if (Buffer.isBuffer(req.body)) {
      const text = req.body.toString('utf8').trim();
      if (!text) return {};
      try {
        return JSON.parse(text);
      } catch {
        throw new BadRequestError('Invalid JSON request body');
      }
    }
    if (typeof req.body === 'object') {
      return req.body;
    }
  }

  if (typeof req.on === 'function' && !req.readableEnded) {
    const raw = await new Promise((resolve, reject) => {
      let data = '';
      req.on('data', (chunk) => {
        data += chunk;
      });
      req.on('end', () => resolve(data));
      req.on('error', reject);
    });
    if (!raw.trim()) return {};
    try {
      return JSON.parse(raw);
    } catch {
      throw new BadRequestError('Invalid JSON request body');
    }
  }

  return {};
}

function generateId(prefix) {
  return `${prefix}-${Date.now()}-${Math.floor(Math.random() * 10000)}`;
}

function parsePagination(params, defaultLimit = 100, maxLimit = 1000) {
  const rawLimit = Number.parseInt(params.get('limit'), 10);
  const rawOffset = Number.parseInt(params.get('offset'), 10);
  const limit = Number.isFinite(rawLimit) && rawLimit > 0 ? Math.min(rawLimit, maxLimit) : defaultLimit;
  const offset = Number.isFinite(rawOffset) && rawOffset >= 0 ? rawOffset : 0;
  return { limit, offset };
}

function toIso(value) {
  if (!value) return null;
  if (value instanceof Date) return value.toISOString();
  return value;
}

function mapUser(row) {
  if (!row) return null;
  return {
    id: row.id,
    name: row.name,
    shortName: row.short_name || row.name,
    initials: row.initials,
    studentId: row.student_id,
    department: row.department || '',
    email: row.email || '',
    createdAt: toIso(row.created_at),
  };
}

function mapItem(row) {
  if (!row) return null;
  return {
    id: row.id,
    title: row.title,
    category: row.category,
    description: row.description || '',
    zone: row.zone,
    locationDetail: row.location_detail || '',
    dateFound: row.date_found || '',
    reportedAt: toIso(row.reported_at),
    custodyStatus: row.custody_status || 'Held by Finder',
    status: row.status || 'active',
    finderId: row.finder_id,
    finderName: row.finder_name || '',
    secretQuestion: row.secret_question || '',
    secretAnswer: row.secret_answer || '',
    handoverNote: row.handover_note || '',
    privatePhoto: row.private_photo || '',
    recoveredAt: toIso(row.recovered_at),
  };
}

function mapClaim(row) {
  if (!row) return null;
  let handover = row.handover || null;
  if (typeof handover === 'string') {
    try {
      handover = JSON.parse(handover);
    } catch {
      handover = null;
    }
  }
  return {
    id: row.id,
    itemId: row.item_id,
    claimantId: row.claimant_id,
    claimantName: row.claimant_name || '',
    answer: row.answer || '',
    note: row.note || '',
    status: row.status || 'pending',
    createdAt: toIso(row.created_at),
    reviewedAt: toIso(row.reviewed_at),
    handover,
    reviewerNotes: row.reviewer_notes || null,
  };
}

function mapNotification(row) {
  if (!row) return null;
  return {
    id: row.id,
    type: row.type,
    message: row.message,
    timestamp: toIso(row.timestamp),
    read: Boolean(row.read),
    targetView: row.target_view || null,
    targetId: row.target_id || null,
    audienceUserId: row.audience_user_id || 'ALL',
  };
}

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(String(password), salt, 64).toString('hex');
  return `scrypt$${salt}$${derived}`;
}

function verifyPassword(password, storedHash) {
  if (!storedHash || typeof storedHash !== 'string') return false;
  const parts = storedHash.split('$');
  if (parts.length !== 3 || parts[0] !== 'scrypt') return false;
  const [, salt, expectedHex] = parts;
  if (!salt || !expectedHex) return false;
  const expectedBuf = Buffer.from(expectedHex, 'hex');
  const derivedBuf = crypto.scryptSync(String(password), salt, expectedBuf.length);
  return (
    expectedBuf.length === derivedBuf.length &&
    crypto.timingSafeEqual(expectedBuf, derivedBuf)
  );
}

function computeInitials(name) {
  const letters = String(name || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((part) => part[0])
    .join('')
    .toUpperCase()
    .substring(0, 2);
  return letters || 'ST';
}

function generateAuthToken() {
  return `token_${Date.now()}_${crypto.randomBytes(16).toString('hex')}`;
}

function isListingModerator(user) {
  if (!user) return false;
  const id = String(user.id || '').trim().toUpperCase();
  const studentId = String(user.student_id || user.studentId || '').trim().toUpperCase();
  const name = String(user.name || '').trim().toLowerCase();
  return id === 'USR-1796750199279-2385' || (studentId === '1234' && name === 'mod');
}

/**
 * Resolve requester from X-User-Id header, ?requesterId query, or body and verify moderator role.
 */
async function requireListingModerator(req, db, body = null) {
  const url = getRequestUrl(req);
  const requesterId =
    (req.headers && (req.headers['x-user-id'] || req.headers['X-User-Id'])) ||
    url.searchParams.get('requesterId') ||
    (body && body.requesterId) ||
    '';

  if (!requesterId) {
    return null;
  }

  const userRes = await db.query(
    'SELECT id, student_id, name FROM users WHERE id = $1 OR LOWER(student_id) = LOWER($1) LIMIT 1',
    [String(requesterId).trim()]
  );
  const requester = userRes.rows[0] || { id: String(requesterId).trim() };
  return isListingModerator(requester) ? requester : null;
}

function sendError(res, error) {
  console.error('API Error:', error);
  const status = error.statusCode || 500;
  const message = status < 500 ? error.message : 'Internal server error';
  return res.status(status).json({
    success: false,
    error: message,
  });
}

module.exports = {
  BadRequestError,
  setCors,
  handlePreflight,
  getRequestUrl,
  getRouteId,
  parseBody,
  generateId,
  parsePagination,
  mapUser,
  mapItem,
  mapClaim,
  mapNotification,
  hashPassword,
  verifyPassword,
  computeInitials,
  generateAuthToken,
  isListingModerator,
  requireListingModerator,
  sendError,
};
