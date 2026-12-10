import nodemailer from "nodemailer";

let transporter = null;

function getTransporter() {
  if (!process.env.SMTP_USER || !process.env.SMTP_PASS) return null;
  if (!transporter) {
    const port = Number(process.env.SMTP_PORT) || 465;
    transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST || "smtp.gmail.com",
      port,
      secure: port === 465, // 465 = SSL, 587 = STARTTLS
      auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
    });
  }
  return transporter;
}

// Sends one email. Returns true/false and never throws,
// so a mail problem can never break an order or a payment.
export async function sendEmail({ to, subject, html, text }) {
  const t = getTransporter();
  if (!t) {
    console.warn("📧 Email skipped: add SMTP_USER and SMTP_PASS to backend .env");
    return false;
  }
  if (!to) return false;
  try {
    await t.sendMail({
      from: process.env.MAIL_FROM || `DecorNest <${process.env.SMTP_USER}>`,
      to,
      subject,
      html,
      text,
    });
    console.log(`📧 Email sent to ${to}: ${subject}`);
    return true;
  } catch (err) {
    console.error(`📧 Email to ${to} failed:`, err.message);
    return false;
  }
}