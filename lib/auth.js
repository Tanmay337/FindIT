/**
 * Shared Authentication Helpers for Sign In, Sign Up, Email OTP, and Password Reset
 */

const crypto = require('crypto');
const db = require('./db');
const {
  generateId,
  mapUser,
  hashPassword,
  verifyPassword,
  computeInitials,
  generateAuthToken,
  ensureExtendedSchema,
  DEMO_ACCOUNT_ID,
  DEMO_ACCOUNT_STUDENT_ID,
  DEMO_ACCOUNT_PASSWORD,
} = require('./api-utils');
const { maskEmail, sendOtpEmail } = require('./mailer');

const DEFAULT_DEMO_PASSWORD = 'campus123';
const OTP_EXPIRY_MINUTES = 10;
const OTP_RESEND_COOLDOWN_SECONDS = 30;
const OTP_MAX_ATTEMPTS = 5;

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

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

async function verifyEmailOtp({ studentId, purpose, code, expectedEmail = '' }) {
  const cleanCode = String(code || '').trim();
  if (!/^\d{6}$/.test(cleanCode)) {
    return { ok: false, status: 400, error: 'Please enter the 6-digit OTP sent to your email.' };
  }

  const otpRes = await db.query(
    `SELECT id, email, code_hash, attempts, expires_at
     FROM email_otps
     WHERE LOWER(student_id) = LOWER($1)
       AND purpose = $2
       AND consumed_at IS NULL
     ORDER BY created_at DESC
     LIMIT 1`,
    [studentId, purpose]
  );

  if (otpRes.rows.length === 0) {
    return { ok: false, status: 400, error: 'No active OTP found. Please click Send OTP first.' };
  }

  const otpRow = otpRes.rows[0];
  if (expectedEmail && otpRow.email.trim().toLowerCase() !== expectedEmail.trim().toLowerCase()) {
    return {
      ok: false,
      status: 400,
      error: 'Email changed after OTP was sent. Please request a new OTP for this email.',
    };
  }

  if (new Date(otpRow.expires_at).getTime() < Date.now()) {
    return { ok: false, status: 400, error: 'OTP has expired. Please request a new OTP.' };
  }

  if ((otpRow.attempts || 0) >= OTP_MAX_ATTEMPTS) {
    return {
      ok: false,
      status: 429,
      error: 'Too many invalid OTP attempts. Please request a new OTP.',
    };
  }

  if (!verifyPassword(cleanCode, otpRow.code_hash)) {
    await db.query('UPDATE email_otps SET attempts = attempts + 1 WHERE id = $1', [otpRow.id]);
    return { ok: false, status: 401, error: 'Invalid OTP code. Please check your email and try again.' };
  }

  await db.query('UPDATE email_otps SET consumed_at = CURRENT_TIMESTAMP WHERE id = $1', [otpRow.id]);
  return { ok: true, email: otpRow.email };
}

async function requestEmailOtp(payload) {
  const studentId = typeof payload.studentId === 'string' ? payload.studentId.trim() : '';
  const inputEmail = typeof payload.email === 'string' ? payload.email.trim().toLowerCase() : '';
  const purpose =
    payload.purpose === 'signup'
      ? 'signup'
      : payload.purpose === 'reset'
        ? 'reset'
        : 'login';

  if (studentId.length < 3) {
    return { status: 400, error: 'Please enter your MAINS ID' };
  }

  await ensureExtendedSchema(db);

  let canonicalStudentId = studentId;
  let targetEmail = inputEmail;
  let studentName = '';

  if (purpose === 'signup') {
    if (!targetEmail || !isValidEmail(targetEmail)) {
      return { status: 400, error: 'Please enter a valid email address to receive your OTP' };
    }

    const rosterRes = await db.query(
      'SELECT student_id, name, claimed_by_user_id FROM student_roster WHERE LOWER(student_id) = LOWER($1) LIMIT 1',
      [studentId]
    );
    if (rosterRes.rows.length === 0) {
      return { status: 403, error: 'You are not a student of MirAI' };
    }

    const rosterEntry = rosterRes.rows[0];
    canonicalStudentId = rosterEntry.student_id;
    studentName = rosterEntry.name;

    if (rosterEntry.claimed_by_user_id) {
      return {
        status: 409,
        error: 'An account with this MAINS ID already exists. Only one account per MAINS ID is allowed.',
      };
    }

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
  } else {
    const userRes = await db.query(
      'SELECT id, name, student_id, email FROM users WHERE LOWER(student_id) = LOWER($1) LIMIT 1',
      [studentId]
    );
    if (userRes.rows.length === 0) {
      return { status: 404, error: 'No account found for this MAINS ID. Please sign up first.' };
    }
    const user = userRes.rows[0];
    canonicalStudentId = user.student_id;
    studentName = user.name;
    targetEmail = String(user.email || '').trim().toLowerCase();

    if (!targetEmail || !isValidEmail(targetEmail)) {
      return {
        status: 400,
        error: 'No email is registered on this account yet. Please sign in with your password.',
      };
    }
  }

  // Enforce short resend cooldown
  const recentRes = await db.query(
    `SELECT created_at
     FROM email_otps
     WHERE LOWER(student_id) = LOWER($1) AND purpose = $2
     ORDER BY created_at DESC
     LIMIT 1`,
    [canonicalStudentId, purpose]
  );
  if (recentRes.rows.length > 0) {
    const elapsedSec = (Date.now() - new Date(recentRes.rows[0].created_at).getTime()) / 1000;
    if (elapsedSec < OTP_RESEND_COOLDOWN_SECONDS) {
      const waitSec = Math.ceil(OTP_RESEND_COOLDOWN_SECONDS - elapsedSec);
      return {
        status: 429,
        error: `Please wait ${waitSec}s before requesting another OTP.`,
      };
    }
  }

  const code = String(crypto.randomInt(100000, 1000000));
  const codeHash = hashPassword(code);
  const otpId = generateId('OTP');
  const expiresAt = new Date(Date.now() + OTP_EXPIRY_MINUTES * 60 * 1000).toISOString();

  await sendOtpEmail({
    to: targetEmail,
    code,
    studentName,
    purpose,
  });

  await db.query(
    `INSERT INTO email_otps (id, student_id, email, purpose, code_hash, expires_at)
     VALUES ($1, $2, $3, $4, $5, $6)`,
    [otpId, canonicalStudentId, targetEmail, purpose, codeHash, expiresAt]
  );

  return {
    status: 200,
    data: {
      maskedEmail: maskEmail(targetEmail),
      expiresInMinutes: OTP_EXPIRY_MINUTES,
      message: `OTP sent to ${maskEmail(targetEmail)}`,
    },
  };
}

async function registerStudent(payload) {
  const studentId = typeof payload.studentId === 'string' ? payload.studentId.trim() : '';
  const email = typeof payload.email === 'string' ? payload.email.trim().toLowerCase() : '';
  const otp = typeof payload.otp === 'string' ? payload.otp.trim() : '';
  const password = typeof payload.password === 'string' ? payload.password : '';

  if (studentId.length < 3) {
    return { status: 400, error: 'Please enter your MAINS ID' };
  }
  if (!email || !isValidEmail(email)) {
    return { status: 400, error: 'Please enter a valid email address' };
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

  const otpCheck = await verifyEmailOtp({
    studentId: canonicalStudentId,
    purpose: 'signup',
    code: otp,
    expectedEmail: email,
  });
  if (!otpCheck.ok) {
    return { status: otpCheck.status, error: otpCheck.error };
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
    [id, officialName, shortName, initials, canonicalStudentId, officialDept, email, passwordHash, now]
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

async function ensureDemoAccount() {
  const existing = await db.query(
    `SELECT id, name, short_name, initials, student_id, department, email, password_hash, created_at
     FROM users
     WHERE LOWER(student_id) = LOWER($1)
     LIMIT 1`,
    [DEMO_ACCOUNT_STUDENT_ID]
  );

  if (existing.rows.length > 0) {
    return existing.rows[0];
  }

  const now = new Date().toISOString();
  const passwordHash = hashPassword(DEMO_ACCOUNT_PASSWORD);
  await db.query(
    `INSERT INTO users (id, name, short_name, initials, student_id, department, email, password_hash, created_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
     ON CONFLICT (id) DO NOTHING`,
    [
      DEMO_ACCOUNT_ID,
      'Demo Student',
      'Demo',
      'DS',
      DEMO_ACCOUNT_STUDENT_ID,
      'Campus Demo Tour',
      '',
      passwordHash,
      now,
    ]
  );

  const recheck = await db.query(
    `SELECT id, name, short_name, initials, student_id, department, email, password_hash, created_at
     FROM users
     WHERE LOWER(student_id) = LOWER($1)
     LIMIT 1`,
    [DEMO_ACCOUNT_STUDENT_ID]
  );

  return recheck.rows[0] || null;
}

async function authenticateStudent(payload) {
  const identifier = typeof payload.studentId === 'string' ? payload.studentId.trim() : '';
  const password = typeof payload.password === 'string' ? payload.password : '';

  if (!identifier || !password) {
    return { status: 400, error: 'MAINS ID and password are required' };
  }

  await ensureExtendedSchema(db);

  if (identifier === DEMO_ACCOUNT_STUDENT_ID) {
    await ensureDemoAccount();
  }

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

async function authenticateWithEmailOtp(payload) {
  const studentId = typeof payload.studentId === 'string' ? payload.studentId.trim() : '';
  const otp = typeof payload.otp === 'string' ? payload.otp.trim() : '';

  if (studentId.length < 3) {
    return { status: 400, error: 'Please enter your MAINS ID' };
  }

  await ensureExtendedSchema(db);

  const result = await db.query(
    `SELECT id, name, short_name, initials, student_id, department, email, created_at
     FROM users
     WHERE LOWER(student_id) = LOWER($1)
     LIMIT 1`,
    [studentId]
  );

  if (result.rows.length === 0) {
    return { status: 404, error: 'No account found for this MAINS ID. Please sign up first.' };
  }

  const user = result.rows[0];
  const otpCheck = await verifyEmailOtp({
    studentId: user.student_id,
    purpose: 'login',
    code: otp,
  });
  if (!otpCheck.ok) {
    return { status: otpCheck.status, error: otpCheck.error };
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
  const otp = typeof payload.otp === 'string' ? payload.otp.trim() : '';
  const newPassword = typeof payload.newPassword === 'string' ? payload.newPassword : '';

  if (studentId.length < 3) {
    return { status: 400, error: 'Please enter your MAINS ID' };
  }
  if (newPassword.length < 6) {
    return { status: 400, error: 'New password must be at least 6 characters' };
  }

  await ensureExtendedSchema(db);

  const result = await db.query(
    'SELECT id, student_id, email FROM users WHERE LOWER(student_id) = LOWER($1) LIMIT 1',
    [studentId]
  );

  if (result.rows.length === 0) {
    return { status: 404, error: 'No account found for this MAINS ID.' };
  }

  const user = result.rows[0];
  const otpCheck = await verifyEmailOtp({
    studentId: user.student_id,
    purpose: 'reset',
    code: otp,
  });
  if (!otpCheck.ok) {
    return { status: otpCheck.status, error: otpCheck.error };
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
  requestEmailOtp,
  registerStudent,
  authenticateStudent,
  authenticateWithEmailOtp,
  resetStudentPassword,
};
