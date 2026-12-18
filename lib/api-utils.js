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
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-User-Id, X-Auth-Token');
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
    listingType: row.listing_type || 'found',
    finderId: row.finder_id,
    finderName: row.finder_name || '',
    secretQuestion: row.secret_question || '',
    secretAnswer: row.secret_answer || '',
    handoverNote: row.handover_note || '',
    privatePhoto: row.private_photo || '',
    recoveredAt: toIso(row.recovered_at),
  };
}

function mapUserForViewer(row, viewerUser = null) {
  const mapped = mapUser(row);
  if (!mapped) return null;
  const isSelfOrMod = Boolean(
    viewerUser && (viewerUser.id === mapped.id || isListingModerator(viewerUser))
  );
  if (!isSelfOrMod) {
    return {
      ...mapped,
      studentId: '',
      email: '',
    };
  }
  return mapped;
}

function mapItemForViewer(row, viewerUser = null, approvedClaimItemIds = new Set()) {
  const mapped = mapItem(row);
  if (!mapped) return null;
  const isFinderOrMod = Boolean(
    viewerUser && (viewerUser.id === mapped.finderId || isListingModerator(viewerUser))
  );
  const hasApprovedClaim = Boolean(
    viewerUser && approvedClaimItemIds && approvedClaimItemIds.has(mapped.id)
  );
  return {
    ...mapped,
    secretAnswer: isFinderOrMod ? mapped.secretAnswer : '',
    handoverNote: isFinderOrMod || hasApprovedClaim ? mapped.handoverNote : '',
    privatePhoto: isFinderOrMod || hasApprovedClaim ? mapped.privatePhoto : '',
  };
}

function generateHandoverCode() {
  return String(crypto.randomInt(100000, 1000000));
}

function deriveLegacyHandoverCode(claimId) {
  const digest = crypto
    .createHmac('sha256', getAuthSecret())
    .update(`handover:${String(claimId || '')}`)
    .digest();
  const num = digest.readUInt32BE(0) % 900000 + 100000;
  return String(num);
}

function mapClaimForViewer(row, itemFinderId, viewerUser = null) {
  const mapped = mapClaim(row);
  if (!mapped) return null;
  const viewerId = viewerUser ? viewerUser.id : '';
  const isMod = Boolean(viewerUser && isListingModerator(viewerUser));
  const isClaimant = Boolean(viewerId && viewerId === mapped.claimantId);
  const isFinder = Boolean(viewerId && itemFinderId && viewerId === itemFinderId);

  if (!isClaimant && !isFinder && !isMod) {
    return {
      ...mapped,
      answer: '',
      note: '',
      handover: null,
      reviewerNotes: null,
    };
  }

  let handover = mapped.handover;
  if (handover && typeof handover === 'object') {
    const code = handover.verificationCode || (mapped.status === 'approved' ? deriveLegacyHandoverCode(mapped.id) : '');
    if (isClaimant || isMod) {
      handover = {
        ...handover,
        ...(code ? { verificationCode: code } : {}),
      };
    } else {
      const { verificationCode, ...restHandover } = handover;
      handover = {
        ...restHandover,
        hasVerificationCode: Boolean(code),
      };
    }
  }

  return {
    ...mapped,
    handover,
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

const TOKEN_TTL_MS = 30 * 24 * 60 * 60 * 1000;

function getAuthSecret() {
  if (process.env.AUTH_SECRET && process.env.AUTH_SECRET.trim()) {
    return process.env.AUTH_SECRET.trim();
  }
  if (process.env.SESSION_SECRET && process.env.SESSION_SECRET.trim()) {
    return process.env.SESSION_SECRET.trim();
  }
  const dbSecret = process.env.DATABASE_URL || process.env.POSTGRES_URL || 'findit-local-auth-secret';
  return crypto.createHash('sha256').update(`findit-auth-key:${dbSecret}`).digest('hex');
}

function generateAuthToken(user = null) {
  const userId = typeof user === 'string' ? user : (user && user.id) || '';
  const studentId = (user && (user.student_id || user.studentId)) || '';
  const now = Date.now();
  const payload = Buffer.from(
    JSON.stringify({
      userId,
      studentId,
      iat: now,
      exp: now + TOKEN_TTL_MS,
    }),
    'utf8'
  ).toString('base64url');
  const sig = crypto.createHmac('sha256', getAuthSecret()).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

function verifyAuthToken(token) {
  if (!token || typeof token !== 'string') return null;
  const parts = token.trim().split('.');
  if (parts.length !== 2) return null;
  const [payloadB64, sigB64] = parts;
  if (!payloadB64 || !sigB64) return null;

  try {
    const expectedSig = crypto.createHmac('sha256', getAuthSecret()).update(payloadB64).digest('base64url');
    const actualBuf = Buffer.from(sigB64, 'utf8');
    const expectedBuf = Buffer.from(expectedSig, 'utf8');
    if (actualBuf.length !== expectedBuf.length || !crypto.timingSafeEqual(actualBuf, expectedBuf)) {
      return null;
    }
    const decoded = JSON.parse(Buffer.from(payloadB64, 'base64url').toString('utf8'));
    if (!decoded || typeof decoded.userId !== 'string' || !decoded.userId) return null;
    if (typeof decoded.exp !== 'number' || decoded.exp <= Date.now()) return null;
    return decoded;
  } catch {
    return null;
  }
}

function extractBearerToken(req) {
  const headers = (req && req.headers) || {};
  const authHeader = headers.authorization || headers.Authorization || '';
  if (typeof authHeader === 'string' && authHeader.toLowerCase().startsWith('bearer ')) {
    return authHeader.slice(7).trim();
  }
  const altHeader = headers['x-auth-token'] || headers['X-Auth-Token'] || '';
  return typeof altHeader === 'string' ? altHeader.trim() : '';
}

async function getAuthenticatedUser(req, db) {
  const token = extractBearerToken(req);
  const claims = verifyAuthToken(token);
  if (!claims) return null;
  const result = await db.query(
    'SELECT id, name, short_name, initials, student_id, department, email, created_at FROM users WHERE id = $1 LIMIT 1',
    [claims.userId]
  );
  return result.rows[0] || null;
}

async function requireAuthenticatedUser(req, res, db) {
  const authUser = await getAuthenticatedUser(req, db);
  if (!authUser) {
    res.status(401).json({
      success: false,
      error: 'Authentication required. Please sign in again.',
    });
    return null;
  }
  return authUser;
}

const MIRAI_STUDENT_ROSTER = [
  ['MAINS-20091', 'Neev Rambhia'],
  ['MAINS-24813', 'Rahul singh'],
  ['MAINS-27172', 'Rochna Sharma'],
  ['MAINS-29301', 'Pratishtha keshri'],
  ['MAINS-30897', 'Abhishek Hiware'],
  ['MAINS-27849', 'Kaushal Dhaked'],
  ['MAINS-33699', 'Manthan Bonde'],
  ['MAINS-35175', 'Simran .'],
  ['MAINS-34207', 'deniyal bunker'],
  ['MAINS-23941', 'Lakshay .'],
  ['MAINS-34737', 'Lalit Choudhary'],
  ['MAINS-33060', 'Divyanshu Jha'],
  ['MAINS-39918', 'Sankalp Singh'],
  ['MAINS-38929', 'Od rahul Rameshbhai'],
  ['MAINS-40692', 'Gargi Baranwal'],
  ['MAINS-38540', 'Nidhi kumari'],
  ['MAINS-39532', 'Mohit upadhyay'],
  ['MAINS-41391', 'Chandra Sekhar Swain'],
  ['MAINS-37966', 'Vaibhav Singh Rao'],
  ['MAINS-40277', 'Prakalp Dwivedi'],
  ['MAINS-41615', 'Ujjal Kumar Singha'],
  ['MAINS-20701', 'Adarsh Kumar'],
  ['MAINS-43084', 'Aditya Verma'],
  ['MAINS-43319', 'Pushkar Shahi'],
  ['MAINS-42018', 'Dipanshu yadav'],
  ['MAINS-43925', 'Tanmay Gupta'],
  ['MAINS-43952', 'Vivek Kumar'],
  ['MAINS-44106', 'Anshu Swami'],
  ['MAINS-42426', 'Shivam Kumar'],
  ['MAINS-44365', 'Yashasvi Sarswat'],
  ['MAINS-45646', 'Himanshu Kumar'],
  ['MAINS-46045', 'Shivendra Pratap Singh'],
  ['MAINS-46524', 'Arman Sharma'],
];

let extendedSchemaReadyPromise = null;
async function ensureExtendedSchema(db) {
  if (!extendedSchemaReadyPromise) {
    extendedSchemaReadyPromise = (async () => {
      await db.query("ALTER TABLE items ADD COLUMN IF NOT EXISTS listing_type VARCHAR(20) DEFAULT 'found'");
      await db.query(`
        CREATE TABLE IF NOT EXISTS student_roster (
          student_id VARCHAR(50) PRIMARY KEY,
          name VARCHAR(255) NOT NULL,
          department VARCHAR(255) DEFAULT '',
          claimed_by_user_id VARCHAR(50),
          claimed_at TIMESTAMP
        )
      `);
      await db.query(`
        CREATE TABLE IF NOT EXISTS email_otps (
          id VARCHAR(50) PRIMARY KEY,
          student_id VARCHAR(50) NOT NULL,
          email VARCHAR(255) NOT NULL,
          purpose VARCHAR(30) NOT NULL,
          code_hash TEXT NOT NULL,
          attempts INT DEFAULT 0,
          expires_at TIMESTAMP NOT NULL,
          consumed_at TIMESTAMP,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
      `);
      const values = [];
      const placeholders = MIRAI_STUDENT_ROSTER.map(([studentId, name], idx) => {
        const base = idx * 2;
        values.push(studentId, name);
        return `($${base + 1}, $${base + 2})`;
      }).join(', ');
      await db.query(
        `INSERT INTO student_roster (student_id, name) VALUES ${placeholders} ON CONFLICT (student_id) DO NOTHING`,
        values
      );
    })().catch((err) => {
      extendedSchemaReadyPromise = null;
      throw err;
    });
  }
  await extendedSchemaReadyPromise;
}

function isListingModerator(user) {
  if (!user) return false;
  const id = String(user.id || '').trim().toUpperCase();
  const studentId = String(user.student_id || user.studentId || '').trim().toUpperCase();
  const name = String(user.name || '').trim().toLowerCase();
  return id === 'USR-1796750199279-2385' || (studentId === '1234' && name === 'mod');
}

const DEMO_ACCOUNT_ID = 'USR-DEMO-123456789';
const DEMO_ACCOUNT_STUDENT_ID = '123456789';
const DEMO_ACCOUNT_PASSWORD = '123456789';

function isDemoAccount(user) {
  if (!user) return false;
  const id = String(user.id || '').trim().toUpperCase();
  const studentId = String(user.student_id || user.studentId || '').trim();
  return id === DEMO_ACCOUNT_ID || studentId === DEMO_ACCOUNT_STUDENT_ID;
}

/**
 * Verify signed session token belongs to the moderator account.
 */
async function requireListingModerator(req, db) {
  const authUser = await getAuthenticatedUser(req, db);
  return authUser && isListingModerator(authUser) ? authUser : null;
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
  mapUserForViewer,
  mapItem,
  mapItemForViewer,
  mapClaim,
  mapClaimForViewer,
  mapNotification,
  hashPassword,
  verifyPassword,
  computeInitials,
  generateAuthToken,
  verifyAuthToken,
  getAuthenticatedUser,
  requireAuthenticatedUser,
  ensureExtendedSchema,
  generateHandoverCode,
  deriveLegacyHandoverCode,
  isListingModerator,
  requireListingModerator,
  DEMO_ACCOUNT_ID,
  DEMO_ACCOUNT_STUDENT_ID,
  DEMO_ACCOUNT_PASSWORD,
  isDemoAccount,
  sendError,
};
