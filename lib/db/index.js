/**
 * FindIT Database Connection
 * PostgreSQL connection pool for Vercel Functions with Neon Serverless
 */

const { Pool } = require('pg');

let pool = null;

/**
 * Resolve and sanitize the PostgreSQL connection string from environment variables.
 */
function getConnectionString() {
  let raw = (process.env.DATABASE_URL || process.env.POSTGRES_URL || '').trim();
  if (!raw) {
    throw new Error('DATABASE_URL environment variable is not configured.');
  }

  // Guard against common copy-paste mistakes in dashboard env vars
  if (raw.startsWith('psql ')) {
    raw = raw.slice(5).trim();
  }
  if (raw.startsWith('DATABASE_URL=')) {
    raw = raw.slice('DATABASE_URL='.length).trim();
  }
  if (
    (raw.startsWith("'") && raw.endsWith("'")) ||
    (raw.startsWith('"') && raw.endsWith('"'))
  ) {
    raw = raw.slice(1, -1).trim();
  }

  // Explicitly normalize sslmode=require/prefer/verify-ca to verify-full to match
  // pg-connection-string's secure behavior without emitting Node security warnings
  try {
    const parsed = new URL(raw);
    const sslmode = parsed.searchParams.get('sslmode');
    if (
      sslmode &&
      ['prefer', 'require', 'verify-ca'].includes(sslmode.toLowerCase()) &&
      !parsed.searchParams.has('uselibpqcompat')
    ) {
      parsed.searchParams.set('sslmode', 'verify-full');
      return parsed.toString();
    }
  } catch {
    // Fall back to raw string if URL parsing fails
  }

  return raw;
}

/**
 * Determine SSL configuration.
 * Neon requires SSL in all environments (dev, preview, and production).
 */
function resolveSslConfig(connectionString) {
  if (/sslmode=disable/i.test(connectionString)) {
    return false;
  }
  const isLocalHost = /^postgres(?:ql)?:\/\/[^/]*@(?:localhost|127\.0\.0\.1)(?::|\/)/i.test(
    connectionString
  );
  if (isLocalHost && !/sslmode=(?:require|verify-ca|verify-full)/i.test(connectionString)) {
    return false;
  }
  return { rejectUnauthorized: false };
}

function getPool() {
  if (!pool) {
    const connectionString = getConnectionString();
    pool = new Pool({
      connectionString,
      ssl: resolveSslConfig(connectionString),
      max: 5,
      idleTimeoutMillis: 15000,
      connectionTimeoutMillis: 10000,
    });

    pool.on('error', (err) => {
      console.error('Unexpected error on PostgreSQL client pool:', err);
      pool = null;
    });
  }
  return pool;
}

module.exports = {
  query: (text, params) => getPool().query(text, params),
  getPool,
};
