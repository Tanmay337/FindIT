/**
 * Lightweight Free Email OTP Mailer (Zero npm dependencies)
 * Supports Brevo (300 free emails/day, no custom domain required) and Resend (100 free emails/day).
 */

function maskEmail(email) {
  const clean = String(email || '').trim().toLowerCase();
  const [local, domain] = clean.split('@');
  if (!local || !domain) return clean;
  if (local.length <= 2) return `${local[0] || '*'}***@${domain}`;
  return `${local.slice(0, 2)}***@${domain}`;
}

function buildOtpEmailContent({ code, studentName, purpose }) {
  const isSignup = purpose === 'signup';
  const isReset = purpose === 'reset';
  const subject = isSignup
    ? `FindIt Verification Code: ${code}`
    : isReset
      ? `FindIt Password Reset Code: ${code}`
      : `FindIt Sign-In Code: ${code}`;
  const heading = isSignup
    ? 'Verify your MirAI FindIt account'
    : isReset
      ? 'Reset your FindIt password'
      : 'Your FindIt sign-in code';
  const greeting = studentName ? `Hi ${studentName},` : 'Hi,';
  const actionLine = isSignup
    ? 'Use this 6-digit code to finish creating your FindIt account:'
    : isReset
      ? 'Use this 6-digit code to reset your FindIt password:'
      : 'Use this 6-digit code to sign in to your FindIt account:';

  const text = `${greeting}\n\n${actionLine}\n\n${code}\n\nThis code expires in 10 minutes. If you didn't request this, you can safely ignore this email.\n\n— FindIt Campus Lost & Found`;

  const html = `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 480px; margin: 0 auto; padding: 24px; color: #1f2937;">
      <h2 style="margin: 0 0 12px; color: #8b1e2b;">${heading}</h2>
      <p style="margin: 0 0 12px; font-size: 15px;">${greeting}</p>
      <p style="margin: 0 0 18px; font-size: 15px;">${actionLine}</p>
      <div style="background: #f9fafb; border: 1px solid #e5e7eb; border-radius: 10px; padding: 16px; text-align: center; margin: 0 0 18px;">
        <span style="font-size: 30px; font-weight: 700; letter-spacing: 6px; color: #111827;">${code}</span>
      </div>
      <p style="margin: 0; font-size: 13px; color: #6b7280;">This code expires in 10 minutes. If you didn't request this, you can safely ignore this email.</p>
    </div>
  `.trim();

  return { subject, text, html };
}

async function sendViaBrevo({ to, subject, text, html }) {
  const apiKey = String(process.env.BREVO_API_KEY || '').trim();
  const fromEmail = String(process.env.OTP_FROM_EMAIL || '').trim();
  const fromName = String(process.env.OTP_FROM_NAME || 'FindIt Campus').trim();

  if (!fromEmail) {
    const err = new Error('Server is missing OTP_FROM_EMAIL environment variable.');
    err.statusCode = 503;
    throw err;
  }

  const resp = await fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    headers: {
      'api-key': apiKey,
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify({
      sender: { name: fromName, email: fromEmail },
      to: [{ email: to }],
      subject,
      textContent: text,
      htmlContent: html,
    }),
  });

  if (!resp.ok) {
    const detail = await resp.text().catch(() => '');
    console.error('Brevo email error:', resp.status, detail);
    const err = new Error('Could not send OTP email right now. Please try again.');
    err.statusCode = 502;
    throw err;
  }
}

async function sendViaResend({ to, subject, text, html }) {
  const apiKey = String(process.env.RESEND_API_KEY || '').trim();
  const fromEmail = String(process.env.OTP_FROM_EMAIL || 'onboarding@resend.dev').trim();
  const fromName = String(process.env.OTP_FROM_NAME || 'FindIt Campus').trim();

  const resp = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from: `${fromName} <${fromEmail}>`,
      to: [to],
      subject,
      text,
      html,
    }),
  });

  if (!resp.ok) {
    const detail = await resp.text().catch(() => '');
    console.error('Resend email error:', resp.status, detail);
    const err = new Error('Could not send OTP email right now. Please try again.');
    err.statusCode = 502;
    throw err;
  }
}

async function sendOtpEmail({ to, code, studentName = '', purpose = 'login' }) {
  const brevoKey = String(process.env.BREVO_API_KEY || '').trim();
  const resendKey = String(process.env.RESEND_API_KEY || '').trim();

  if (!brevoKey && !resendKey) {
    const err = new Error(
      'Email OTP is not configured on the server yet (add BREVO_API_KEY and OTP_FROM_EMAIL in Vercel).'
    );
    err.statusCode = 503;
    throw err;
  }

  const content = buildOtpEmailContent({ code, studentName, purpose });
  if (brevoKey) {
    await sendViaBrevo({ to, ...content });
  } else {
    await sendViaResend({ to, ...content });
  }
}

module.exports = {
  maskEmail,
  sendOtpEmail,
};
