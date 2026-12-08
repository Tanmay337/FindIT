/**
 * Shared Authentication Helpers for Sign In, Sign Up, and Password Reset
 */

const db = require('./db');
const {
  generateId,
  mapUser,
  hashPassword,
  verifyPassword,
  computeInitials,
  generateAuthToken,
} = require('./api-utils');

const DEFAULT_DEMO_PASSWORD = 'campus123';

async function registerStudent(payload) {
  const name = typeof payload.name === 'string' ? payload.name.trim() : '';
  const studentId = typeof payload.studentId === 'string' ? payload.studentId.trim() : '';
  const department = typeof payload.department === 'string' ? payload.department.trim() : '';
  const email = typeof payload.email === 'string' ? payload.email.trim() : '';
  const password = typeof payload.password === 'string' ? payload.password : '';

  if (name.length < 2) {
    return { status: 400, error: 'Full name must be at least 2 characters' };
  }
  if (studentId.length < 3) {
    return { status: 400, error: 'Student ID must be at least 3 characters' };
  }
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { status: 400, error: 'Please provide a valid campus email address' };
  }
  if (password.length < 6) {
    return { status: 400, error: 'Password must be at least 6 characters' };
  }

  const existing = await db.query(
    'SELECT id FROM users WHERE LOWER(student_id) = LOWER($1) LIMIT 1',
    [studentId]
  );
  if (existing.rows.length > 0) {
    return {
      status: 409,
      error: 'An account with this Student ID already exists. Please sign in instead.',
    };
  }

  const id = generateId('USR');
  const now = new Date().toISOString();
  const shortName = name.split(/\s+/)[0];
  const initials = computeInitials(name);
  const passwordHash = hashPassword(password);

  const insertResult = await db.query(
    `INSERT INTO users (id, name, short_name, initials, student_id, department, email, password_hash, created_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
     RETURNING id, name, short_name, initials, student_id, department, email, created_at`,
    [id, name, shortName, initials, studentId, department, email, passwordHash, now]
  );

  return {
    status: 201,
    data: {
      user: mapUser(insertResult.rows[0]),
      token: generateAuthToken(),
    },
  };
}

async function authenticateStudent(payload) {
  const studentId = typeof payload.studentId === 'string' ? payload.studentId.trim() : '';
  const password = typeof payload.password === 'string' ? payload.password : '';

  if (!studentId || !password) {
    return { status: 400, error: 'Student ID and password are required' };
  }

  // Single query fetches all needed fields
  const result = await db.query(
    `SELECT id, name, short_name, initials, student_id, department, email, password_hash, created_at
     FROM users WHERE LOWER(student_id) = LOWER($1) LIMIT 1`,
    [studentId]
  );

  if (result.rows.length === 0) {
    return { status: 401, error: 'Invalid Student ID or password' };
  }

  const user = result.rows[0];

  if (user.password_hash) {
    if (!verifyPassword(password, user.password_hash)) {
      return { status: 401, error: 'Invalid Student ID or password' };
    }
  } else {
    // Legacy seeded demo rows created before password_hash existed
    if (password !== DEFAULT_DEMO_PASSWORD) {
      return { status: 401, error: 'Invalid Student ID or password' };
    }
    // Async password hash update - don't await to avoid blocking login
    db.query('UPDATE users SET password_hash = $1 WHERE id = $2', [
      hashPassword(password),
      user.id,
    ]).catch((err) => console.warn('Failed to update legacy password hash:', err));
  }

  return {
    status: 200,
    data: {
      user: mapUser(user),
      token: generateAuthToken(),
    },
  };
}

async function resetStudentPassword(payload) {
  const studentId = typeof payload.studentId === 'string' ? payload.studentId.trim() : '';
  const email = typeof payload.email === 'string' ? payload.email.trim() : '';
  const newPassword = typeof payload.newPassword === 'string' ? payload.newPassword : '';

  if (!studentId || !email) {
    return { status: 400, error: 'Student ID and registered campus email are required' };
  }
  if (newPassword.length < 6) {
    return { status: 400, error: 'New password must be at least 6 characters' };
  }

  const result = await db.query(
    'SELECT id, email FROM users WHERE LOWER(student_id) = LOWER($1) LIMIT 1',
    [studentId]
  );

  if (result.rows.length === 0) {
    return { status: 404, error: 'No account found for that Student ID and Campus Email' };
  }

  const user = result.rows[0];
  if (!user.email || user.email.trim().toLowerCase() !== email.toLowerCase()) {
    return { status: 400, error: 'Student ID and Campus Email do not match our records' };
  }

  const passwordHash = hashPassword(newPassword);
  await db.query('UPDATE users SET password_hash = $1 WHERE id = $2', [passwordHash, user.id]);

  return {
    status: 200,
    data: {
      message: 'Password has been reset successfully. You can now sign in.',
    },
  };
}

module.exports = {
  DEFAULT_DEMO_PASSWORD,
  registerStudent,
  authenticateStudent,
  resetStudentPassword,
};
