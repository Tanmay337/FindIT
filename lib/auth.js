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
  ensureExtendedSchema,
} = require('./api-utils');

const DEFAULT_DEMO_PASSWORD = 'campus123';

async function lookupRosterStudent(studentId) {
  const cleanId = typeof studentId === 'string' ? studentId.trim() : '';
  if (!cleanId) {
    return { status: 400, error: 'MAINS ID is required' };
  }

  await ensureExtendedSchema(db);

  const result = await db.query(
    'SELECT student_id, name, department, claimed_by_user_id FROM student_roster WHERE LOWER(student_id) = LOWER($1) LIMIT 1',
    [cleanId]
  );

  if (result.rows.length === 0) {
    return {
      status: 200,
      data: {
        found: false,
        claimed: false,
        student: null,
      },
    };
  }

  const row = result.rows[0];
  let claimed = Boolean(row.claimed_by_user_id);
  if (!claimed) {
    const userExists = await db.query(
      'SELECT id FROM users WHERE LOWER(student_id) = LOWER($1) LIMIT 1',
      [row.student_id]
    );
    claimed = userExists.rows.length > 0;
  }

  return {
    status: 200,
    data: {
      found: true,
      claimed,
      student: {
        studentId: row.student_id,
        name: row.name,
        department: row.department || '',
      },
    },
  };
}

async function registerStudent(payload) {
  const studentId = typeof payload.studentId === 'string' ? payload.studentId.trim() : '';
  const password = typeof payload.password === 'string' ? payload.password : '';

  if (studentId.length < 3) {
    return { status: 400, error: 'Please enter your MAINS ID' };
  }
  if (password.length < 6) {
    return { status: 400, error: 'Password must be at least 6 characters' };
  }

  await ensureExtendedSchema(db);

  const rosterRes = await db.query(
    'SELECT student_id, name, department, claimed_by_user_id FROM student_roster WHERE LOWER(student_id) = LOWER($1) LIMIT 1',
    [studentId]
  );

  if (rosterRes.rows.length === 0) {
    return {
      status: 403,
      error: 'You are not a student of MirAI',
    };
  }

  const rosterEntry = rosterRes.rows[0];
  if (rosterEntry.claimed_by_user_id) {
    return {
      status: 409,
      error: 'An account with this MAINS ID already exists. Only one account per MAINS ID is allowed.',
    };
  }

  const canonicalStudentId = rosterEntry.student_id;
  const officialName = rosterEntry.name;
  const officialDept = rosterEntry.department || '';

  const existing = await db.query(
    'SELECT id FROM users WHERE LOWER(student_id) = LOWER($1) LIMIT 1',
    [canonicalStudentId]
  );
  if (existing.rows.length > 0) {
    return {
      status: 409,
      error: 'An account with this MAINS ID already exists. Only one account per MAINS ID is allowed.',
    };
  }

  const id = generateId('USR');
  const now = new Date().toISOString();
  const shortName = officialName.split(/\s+/)[0] || officialName;
  const initials = computeInitials(officialName);
  const passwordHash = hashPassword(password);

  const insertResult = await db.query(
    `INSERT INTO users (id, name, short_name, initials, student_id, department, email, password_hash, created_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
     RETURNING id, name, short_name, initials, student_id, department, email, created_at`,
    [id, officialName, shortName, initials, canonicalStudentId, officialDept, '', passwordHash, now]
  );

  await db.query(
    'UPDATE student_roster SET claimed_by_user_id = $1, claimed_at = CURRENT_TIMESTAMP WHERE student_id = $2',
    [id, canonicalStudentId]
  );

  return {
    status: 201,
    data: {
      user: mapUser(insertResult.rows[0]),
      token: generateAuthToken(insertResult.rows[0]),
    },
  };
}

async function authenticateStudent(payload) {
  const identifier = typeof payload.studentId === 'string' ? payload.studentId.trim() : '';
  const password = typeof payload.password === 'string' ? payload.password : '';

  if (!identifier || !password) {
    return { status: 400, error: 'MAINS ID and password are required' };
  }

  await ensureExtendedSchema(db);

  const result = await db.query(
    `SELECT id, name, short_name, initials, student_id, department, email, password_hash, created_at
     FROM users
     WHERE LOWER(student_id) = LOWER($1)
     LIMIT 1`,
    [identifier]
  );

  if (result.rows.length === 0) {
    return { status: 401, error: 'Invalid MAINS ID or password' };
  }

  const user = result.rows[0];

  if (user.password_hash) {
    if (!verifyPassword(password, user.password_hash)) {
      return { status: 401, error: 'Invalid MAINS ID or password' };
    }
  } else {
    if (password !== DEFAULT_DEMO_PASSWORD) {
      return { status: 401, error: 'Invalid MAINS ID or password' };
    }
    await db.query('UPDATE users SET password_hash = $1 WHERE id = $2', [
      hashPassword(password),
      user.id,
    ]);
  }

  return {
    status: 200,
    data: {
      user: mapUser(user),
      token: generateAuthToken(user),
    },
  };
}

async function resetStudentPassword(payload) {
  const studentId = typeof payload.studentId === 'string' ? payload.studentId.trim() : '';
  const email = typeof payload.email === 'string' ? payload.email.trim() : '';
  const newPassword = typeof payload.newPassword === 'string' ? payload.newPassword : '';

  if (!studentId || !email) {
    return { status: 400, error: 'MAINS ID and registered campus email are required' };
  }
  if (newPassword.length < 6) {
    return { status: 400, error: 'New password must be at least 6 characters' };
  }

  const result = await db.query(
    'SELECT id, email FROM users WHERE LOWER(student_id) = LOWER($1) LIMIT 1',
    [studentId]
  );

  if (result.rows.length === 0) {
    return { status: 404, error: 'No account found for that MAINS ID and Campus Email' };
  }

  const user = result.rows[0];
  if (!user.email || user.email.trim().toLowerCase() !== email.toLowerCase()) {
    return { status: 400, error: 'MAINS ID and Campus Email do not match our records' };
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
  lookupRosterStudent,
  registerStudent,
  authenticateStudent,
  resetStudentPassword,
};
