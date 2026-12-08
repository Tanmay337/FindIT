/**
 * Shared Authentication Helpers for Sign In & Sign Up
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
} = require('./api-utils');

const DEFAULT_DEMO_PASSWORD = 'campus123';
const OTP_TTL_MINUTES = 10;
const OTP_MAX_ATTEMPTS = 3;
const RESEND_COOLDOWN_SECONDS = 30;

/**
 * Generate a 6-digit OTP code
 */
function generateOTP() {
  return String(Math.floor(100000 + Math.random() * 900000));
}

/**
 * Hash an OTP code for storage
 */
function hashOTP(code) {
  const salt = crypto.randomBytes(8).toString('hex');
  const derived = crypto.scryptSync(String(code), salt, 32).toString('hex');
  return `scrypt$${salt}$${derived}`;
}

/**
 * Verify an OTP code against stored hash
 */
function verifyOTP(code, storedHash) {
  if (!storedHash || typeof storedHash !== 'string') return false;
  const parts = storedHash.split('$');
  if (parts.length !== 3 || parts[0] !== 'scrypt') return false;
  const [, salt, expectedHex] = parts;
  if (!salt || !expectedHex) return false;
  const expectedBuf = Buffer.from(expectedHex, 'hex');
  const derivedBuf = crypto.scryptSync(String(code), salt, expectedBuf.length);
  return (
    expectedBuf.length === derivedBuf.length &&
    crypto.timingSafeEqual(expectedBuf, derivedBuf)
  );
}

/**
 * Send OTP via email (Resend/SMTP) or demo fallback
 */
async function sendOTPEmail(email, code, purpose) {
  const resendApiKey = process.env.RESEND_API_KEY;
  const fromEmail = process.env.FROM_EMAIL || 'FindIt Campus <noreply@findit-campus.edu>';
  
  if (resendApiKey) {
    try {
      const response = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${resendApiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: fromEmail,
          to: [email],
          subject: `FindIt Campus - Your ${purpose === 'signup' ? 'Account Verification' : 'Password Reset'} Code`,
          html: `
            <div style="font-family: system-ui, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
              <h1 style="color: #2563eb;">FindIt Campus</h1>
              <p>Your verification code is:</p>
              <div style="font-size: 32px; font-weight: 700; letter-spacing: 8px; background: #f1f5f9; padding: 16px; border-radius: 8px; text-align: center; margin: 16px 0; font-family: monospace;">${code}</div>
              <p>This code expires in ${OTP_TTL_MINUTES} minutes.</p>
              <p style="color: #64748b; font-size: 14px;">If you didn't request this, please ignore this email.</p>
            </div>
          `,
        }),
      });
      if (!response.ok) throw new Error('Resend API error');
      return { success: true, provider: 'resend' };
    } catch (e) {
      console.error('Resend email error:', e);
    }
  }
  
  // Demo/dev fallback - log to console
  console.log(`[DEMO OTP EMAIL] To: ${email} | Code: ${code} | Purpose: ${purpose} | Expires in ${OTP_TTL_MINUTES} min`);
  return { success: true, provider: 'demo', demoCode: code };
}

/**
 * Send OTP via SMS (Twilio) or demo fallback
 */
async function sendOTPSMS(phone, code, purpose) {
  const accountSid = process.env.TWILIO_ACCOUNT_SID;
  const authToken = process.env.TWILIO_AUTH_TOKEN;
  const fromNumber = process.env.TWILIO_FROM_NUMBER;
  
  if (accountSid && authToken && fromNumber) {
    try {
      const response = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${accountSid}/Messages.json`, {
        method: 'POST',
        headers: {
          'Authorization': 'Basic ' + Buffer.from(`${accountSid}:${authToken}`).toString('base64'),
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: new URLSearchParams({
          From: fromNumber,
          To: phone,
          Body: `FindIt Campus: Your ${purpose === 'signup' ? 'account verification' : 'password reset'} code is ${code}. Expires in ${OTP_TTL_MINUTES} min.`,
        }),
      });
      if (!response.ok) throw new Error('Twilio API error');
      return { success: true, provider: 'twilio' };
    } catch (e) {
      console.error('Twilio SMS error:', e);
    }
  }
  
  // Demo/dev fallback - log to console
  console.log(`[DEMO OTP SMS] To: ${phone} | Code: ${code} | Purpose: ${purpose} | Expires in ${OTP_TTL_MINUTES} min`);
  return { success: true, provider: 'demo', demoCode: code };
}

/**
 * Store OTP code in database
 */
async function storeOTP(userId, contactValue, contactType, code, purpose) {
  const id = generateId('OTP');
  const expiresAt = new Date(Date.now() + OTP_TTL_MINUTES * 60 * 1000).toISOString();
  const codeHash = hashOTP(code);
  
  await db.query(
    `INSERT INTO otp_codes (id, user_id, contact_value, contact_type, code_hash, purpose, expires_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7)`,
    [id, userId, contactValue, contactType, codeHash, purpose, expiresAt]
  );
  
  return { id, expiresAt };
}

/**
 * Verify OTP code and mark as consumed
 */
async function verifyOTPCode(userId, contactValue, contactType, code, purpose) {
  const result = await db.query(
    `SELECT id, code_hash, attempts, expires_at, consumed_at
     FROM otp_codes
     WHERE user_id = $1 AND contact_value = $2 AND contact_type = $3 AND purpose = $4
     ORDER BY created_at DESC LIMIT 1`,
    [userId, contactValue, contactType, purpose]
  );
  
  if (result.rows.length === 0) {
    return { success: false, error: 'No OTP found. Please request a new code.' };
  }
  
  const otp = result.rows[0];
  
  if (otp.consumed_at) {
    return { success: false, error: 'This code has already been used. Please request a new one.' };
  }
  
  if (new Date(otp.expires_at) < new Date()) {
    return { success: false, error: 'Code has expired. Please request a new one.' };
  }
  
  if (otp.attempts >= OTP_MAX_ATTEMPTS) {
    return { success: false, error: 'Too many failed attempts. Please request a new code.' };
  }
  
  if (!verifyOTP(code, otp.code_hash)) {
    await db.query(
      'UPDATE otp_codes SET attempts = attempts + 1 WHERE id = $1',
      [otp.id]
    );
    return { success: false, error: `Invalid code. ${OTP_MAX_ATTEMPTS - otp.attempts - 1} attempts remaining.` };
  }
  
  await db.query(
    'UPDATE otp_codes SET consumed_at = NOW() WHERE id = $1',
    [otp.id]
  );
  
  return { success: true };
}

/**
 * Check if we can resend OTP (cooldown)
 */
async function canResendOTP(userId, contactValue, contactType, purpose) {
  const result = await db.query(
    `SELECT created_at FROM otp_codes
     WHERE user_id = $1 AND contact_value = $2 AND contact_type = $3 AND purpose = $4
     ORDER BY created_at DESC LIMIT 1`,
    [userId, contactValue, contactType, purpose]
  );
  
  if (result.rows.length === 0) return { canResend: true };
  
  const lastSent = new Date(result.rows[0].created_at);
  const elapsed = (Date.now() - lastSent.getTime()) / 1000;
  
  if (elapsed < RESEND_COOLDOWN_SECONDS) {
    return { 
      canResend: false, 
      waitSeconds: Math.ceil(RESEND_COOLDOWN_SECONDS - elapsed) 
    };
  }
  
  return { canResend: true };
}

/**
 * Send OTP for signup verification
 */
async function sendSignupOTP(payload) {
  const studentId = typeof payload.studentId === 'string' ? payload.studentId.trim() : '';
  const email = typeof payload.email === 'string' ? payload.email.trim() : '';
  const phone = typeof payload.phone === 'string' ? payload.phone.trim() : '';
  const preferredMethod = typeof payload.verificationMethod === 'string' ? payload.verificationMethod : 'email';
  
  if (!studentId) {
    return { status: 400, error: 'Student ID is required' };
  }
  
  if (!email && !phone) {
    return { status: 400, error: 'Campus email or mobile number is required for verification' };
  }
  
  // Check if user already exists
  const existing = await db.query(
    'SELECT id, is_verified, email, phone FROM users WHERE LOWER(student_id) = LOWER($1) LIMIT 1',
    [studentId]
  );
  
  if (existing.rows.length > 0) {
    const user = existing.rows[0];
    if (user.is_verified) {
      return { status: 409, error: 'An account with this Student ID already exists. Please sign in instead.' };
    }
    // User exists but not verified - can resend OTP
    const contactValue = preferredMethod === 'phone' && user.phone ? user.phone : user.email;
    const contactType = preferredMethod === 'phone' && user.phone ? 'phone' : 'email';
    
    const cooldown = await canResendOTP(user.id, contactValue, contactType, 'signup');
    if (!cooldown.canResend) {
      return { 
        status: 429, 
        error: `Please wait ${cooldown.waitSeconds} seconds before requesting a new code.` 
      };
    }
    
    const code = generateOTP();
    await storeOTP(user.id, contactValue, contactType, code, 'signup');
    const sent = contactType === 'phone' 
      ? await sendOTPSMS(contactValue, code, 'signup')
      : await sendOTPEmail(contactValue, code, 'signup');
    
    return {
      status: 200,
      data: { 
        userId: user.id,
        contactType,
        contactValue: contactType === 'phone' ? maskPhone(contactValue) : maskEmail(contactValue),
        demoCode: sent.demoCode,
        provider: sent.provider,
      }
    };
  }
  
  // New user - will create after OTP verification
  // For now, we create a pending user record
  const name = typeof payload.name === 'string' ? payload.name.trim() : '';
  const department = typeof payload.department === 'string' ? payload.department.trim() : '';
  const password = typeof payload.password === 'string' ? payload.password : '';
  
  if (name.length < 2) {
    return { status: 400, error: 'Full name must be at least 2 characters' };
  }
  if (studentId.length < 3) {
    return { status: 400, error: 'Student ID must be at least 3 characters' };
  }
  if (password.length < 6) {
    return { status: 400, error: 'Password must be at least 6 characters' };
  }
  
  const contactValue = preferredMethod === 'phone' && phone ? phone : email;
  const contactType = preferredMethod === 'phone' && phone ? 'phone' : 'email';
  
  if (!contactValue) {
    return { status: 400, error: `${contactType === 'phone' ? 'Mobile number' : 'Campus email'} is required` };
  }
  
  const code = generateOTP();
  
  // Create user with is_verified = false
  const id = generateId('USR');
  const now = new Date().toISOString();
  const shortName = name.split(/\s+/)[0];
  const initials = computeInitials(name);
  const passwordHash = hashPassword(password);
  
  await db.query(
    `INSERT INTO users (id, name, short_name, initials, student_id, department, email, phone, verification_method, is_verified, password_hash, created_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)`,
    [id, name, shortName, initials, studentId, department, email || null, phone || null, contactType, false, passwordHash, now]
  );
  
  await storeOTP(id, contactValue, contactType, code, 'signup');
  const sent = contactType === 'phone' 
    ? await sendOTPSMS(contactValue, code, 'signup')
    : await sendOTPEmail(contactValue, code, 'signup');
  
  return {
    status: 200,
    data: { 
      userId: id,
      contactType,
      contactValue: contactType === 'phone' ? maskPhone(contactValue) : maskEmail(contactValue),
      demoCode: sent.demoCode,
      provider: sent.provider,
    }
  };
}

/**
 * Verify signup OTP and activate account
 */
async function verifySignupOTP(payload) {
  const studentId = typeof payload.studentId === 'string' ? payload.studentId.trim() : '';
  const code = typeof payload.code === 'string' ? payload.code.trim() : '';
  const contactType = typeof payload.contactType === 'string' ? payload.contactType : 'email';
  
  if (!studentId || !code) {
    return { status: 400, error: 'Student ID and OTP code are required' };
  }
  
  if (code.length !== 6 || !/^\d{6}$/.test(code)) {
    return { status: 400, error: 'Please enter a valid 6-digit code' };
  }
  
  const userResult = await db.query(
    'SELECT id, email, phone, is_verified FROM users WHERE LOWER(student_id) = LOWER($1) LIMIT 1',
    [studentId]
  );
  
  if (userResult.rows.length === 0) {
    return { status: 404, error: 'No pending registration found for this Student ID' };
  }
  
  const user = userResult.rows[0];
  
  if (user.is_verified) {
    return { status: 400, error: 'Account already verified. Please sign in.' };
  }
  
  const contactValue = contactType === 'phone' ? user.phone : user.email;
  
  if (!contactValue) {
    return { status: 400, error: `No ${contactType} on file for verification` };
  }
  
  const verifyResult = await verifyOTPCode(user.id, contactValue, contactType, code, 'signup');
  if (!verifyResult.success) {
    return { status: 400, error: verifyResult.error };
  }
  
  // Mark user as verified
  await db.query(
    'UPDATE users SET is_verified = TRUE, verification_method = $1 WHERE id = $2',
    [contactType, user.id]
  );
  
  const updatedUser = await db.query(
    'SELECT id, name, short_name, initials, student_id, department, email, phone, is_verified, created_at FROM users WHERE id = $1',
    [user.id]
  );
  
  return {
    status: 200,
    data: {
      user: mapUser(updatedUser.rows[0]),
      token: generateAuthToken(),
    }
  };
}

/**
 * Send OTP for password reset
 */
async function sendPasswordResetOTP(payload) {
  const studentId = typeof payload.studentId === 'string' ? payload.studentId.trim() : '';
  const contactType = typeof payload.contactType === 'string' ? payload.contactType : 'email';
  
  if (!studentId) {
    return { status: 400, error: 'Student ID is required' };
  }
  
  const userResult = await db.query(
    'SELECT id, email, phone, is_verified FROM users WHERE LOWER(student_id) = LOWER($1) LIMIT 1',
    [studentId]
  );
  
  if (userResult.rows.length === 0) {
    // Don't reveal if account exists
    return { 
      status: 200, 
      data: { message: 'If an account exists, a reset code has been sent.' } 
    };
  }
  
  const user = userResult.rows[0];
  const contactValue = contactType === 'phone' ? user.phone : user.email;
  
  if (!contactValue) {
    return { status: 400, error: `No ${contactType} registered for this account` };
  }
  
  const cooldown = await canResendOTP(user.id, contactValue, contactType, 'password_reset');
  if (!cooldown.canResend) {
    return { 
      status: 429, 
      error: `Please wait ${cooldown.waitSeconds} seconds before requesting a new code.` 
    };
  }
  
  const code = generateOTP();
  await storeOTP(user.id, contactValue, contactType, code, 'password_reset');
  const sent = contactType === 'phone' 
    ? await sendOTPSMS(contactValue, code, 'password_reset')
    : await sendOTPEmail(contactValue, code, 'password_reset');
  
  return {
    status: 200,
    data: { 
      userId: user.id,
      contactType,
      contactValue: contactType === 'phone' ? maskPhone(contactValue) : maskEmail(contactValue),
      demoCode: sent.demoCode,
      provider: sent.provider,
    }
  };
}

/**
 * Verify password reset OTP and update password
 */
async function verifyPasswordResetOTP(payload) {
  const studentId = typeof payload.studentId === 'string' ? payload.studentId.trim() : '';
  const code = typeof payload.code === 'string' ? payload.code.trim() : '';
  const newPassword = typeof payload.newPassword === 'string' ? payload.newPassword : '';
  const contactType = typeof payload.contactType === 'string' ? payload.contactType : 'email';
  
  if (!studentId || !code || !newPassword) {
    return { status: 400, error: 'Student ID, OTP code, and new password are required' };
  }
  
  if (code.length !== 6 || !/^\d{6}$/.test(code)) {
    return { status: 400, error: 'Please enter a valid 6-digit code' };
  }
  
  if (newPassword.length < 6) {
    return { status: 400, error: 'Password must be at least 6 characters' };
  }
  
  const userResult = await db.query(
    'SELECT id, email, phone FROM users WHERE LOWER(student_id) = LOWER($1) LIMIT 1',
    [studentId]
  );
  
  if (userResult.rows.length === 0) {
    return { status: 404, error: 'Account not found' };
  }
  
  const user = userResult.rows[0];
  const contactValue = contactType === 'phone' ? user.phone : user.email;
  
  if (!contactValue) {
    return { status: 400, error: `No ${contactType} on file for verification` };
  }
  
  const verifyResult = await verifyOTPCode(user.id, contactValue, contactType, code, 'password_reset');
  if (!verifyResult.success) {
    return { status: 400, error: verifyResult.error };
  }
  
  const passwordHash = hashPassword(newPassword);
  await db.query(
    'UPDATE users SET password_hash = $1 WHERE id = $2',
    [passwordHash, user.id]
  );
  
  return {
    status: 200,
    data: { message: 'Password has been reset successfully. You can now sign in.' }
  };
}

function maskEmail(email) {
  if (!email) return '';
  const [local, domain] = email.split('@');
  if (!local || !domain) return email;
  const masked = local.length > 2 
    ? local[0] + '*'.repeat(local.length - 2) + local[local.length - 1]
    : local[0] + '*';
  return `${masked}@${domain}`;
}

function maskPhone(phone) {
  if (!phone) return '';
  const digits = phone.replace(/\D/g, '');
  if (digits.length <= 4) return '*'.repeat(digits.length);
  return '*'.repeat(digits.length - 4) + digits.slice(-4);
}

async function registerStudent(payload) {
  const name = typeof payload.name === 'string' ? payload.name.trim() : '';
  const studentId = typeof payload.studentId === 'string' ? payload.studentId.trim() : '';
  const department = typeof payload.department === 'string' ? payload.department.trim() : '';
  const email = typeof payload.email === 'string' ? payload.email.trim() : '';
  const phone = typeof payload.phone === 'string' ? payload.phone.trim() : '';
  const password = typeof payload.password === 'string' ? payload.password : '';

  if (name.length < 2) {
    return { status: 400, error: 'Full name must be at least 2 characters' };
  }
  if (studentId.length < 3) {
    return { status: 400, error: 'Student ID must be at least 3 characters' };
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
    `INSERT INTO users (id, name, short_name, initials, student_id, department, email, phone, is_verified, password_hash, created_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
     RETURNING id, name, short_name, initials, student_id, department, email, phone, is_verified, created_at`,
    [id, name, shortName, initials, studentId, department, email || null, phone || null, false, passwordHash, now]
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

  // Single query fetches all needed fields including new auth columns
  const result = await db.query(
    `SELECT id, name, short_name, initials, student_id, department, email, 
            phone, verification_method, is_verified, password_hash, created_at 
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
    ]).catch(err => console.warn('Failed to update legacy password hash:', err));
  }

  return {
    status: 200,
    data: {
      user: mapUser(user),
      token: generateAuthToken(),
    },
  };
}

module.exports = {
  DEFAULT_DEMO_PASSWORD,
  registerStudent,
  authenticateStudent,
};
