const nodemailer = require("nodemailer");

// Builds a transporter from env vars. If SMTP isn't configured, falls back to
// logging the email to the console so local dev / demo mode still works.
function buildTransporter() {
  if (!process.env.SMTP_USER || !process.env.SMTP_PASS) {
    return null;
  }

  // SMTP_SERVICE lets you skip host/port entirely for well-known providers,
  // e.g. SMTP_SERVICE=gmail + SMTP_USER=you@gmail.com + SMTP_PASS=<16-char App Password>.
  // Gmail requires an App Password (not your normal Google password) - see
  // server/.env.example for the exact steps to generate one.
  if (process.env.SMTP_SERVICE) {
    return nodemailer.createTransport({
      service: process.env.SMTP_SERVICE,
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });
  }

  if (!process.env.SMTP_HOST) {
    return null;
  }

  return nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT) || 587,
    secure: Number(process.env.SMTP_PORT) === 465,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });
}

/**
 * Sends an email, or logs it to the console if SMTP is not configured
 * (so registration/reset flows still work in local/dev/demo environments).
 */
async function sendEmail({ to, subject, html, text }) {
  const transporter = buildTransporter();
  const from = process.env.SMTP_FROM || "University of Jhang LMS <no-reply@uoj.edu.pk>";

  if (!transporter) {
    console.log("=== EMAIL (SMTP not configured, logging instead) ===");
    console.log(`To: ${to}`);
    console.log(`Subject: ${subject}`);
    console.log(text || html);
    console.log("=====================================================");
    return { logged: true };
  }

  return transporter.sendMail({ from, to, subject, html, text });
}

async function sendVerificationEmail(user, token) {
  const clientUrl = process.env.CLIENT_URL || "http://localhost:5173";
  const verifyUrl = `${clientUrl}/verify-email/${token}`;
  await sendEmail({
    to: user.email,
    subject: "Verify your University of Jhang LMS account",
    html: `<p>Hi ${user.name},</p>
      <p>Please verify your email address to activate your account:</p>
      <p><a href="${verifyUrl}">${verifyUrl}</a></p>
      <p>This link expires in 24 hours.</p>`,
    text: `Hi ${user.name}, verify your account here: ${verifyUrl} (expires in 24 hours)`,
  });
}

async function sendPasswordResetEmail(user, token) {
  const clientUrl = process.env.CLIENT_URL || "http://localhost:5173";
  const resetUrl = `${clientUrl}/reset-password/${token}`;
  await sendEmail({
    to: user.email,
    subject: "Reset your University of Jhang LMS password",
    html: `<p>Hi ${user.name},</p>
      <p>You requested a password reset. Click the link below to set a new password:</p>
      <p><a href="${resetUrl}">${resetUrl}</a></p>
      <p>This link expires in 1 hour. If you didn't request this, you can ignore this email.</p>`,
    text: `Hi ${user.name}, reset your password here: ${resetUrl} (expires in 1 hour)`,
  });
}

module.exports = { sendEmail, sendVerificationEmail, sendPasswordResetEmail };
