import nodemailer from 'nodemailer';
import { env, isSmtpConfigured } from '../config/env.js';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function isValidEmailSyntax(email) {
  return typeof email === 'string' && EMAIL_REGEX.test(email.trim().toLowerCase());
}

export function isAllowedCollegeEmail(email) {
  if (!isValidEmailSyntax(email)) return false;
  const domain = email.trim().toLowerCase().split('@')[1];
  if (!domain) return false;

  return env.allowedEmailDomains.some((allowed) => {
    if (allowed.startsWith('.')) {
      return domain.endsWith(allowed) && domain.length > allowed.length;
    }
    return domain === allowed || domain.endsWith(`.${allowed}`);
  });
}

let transporter = null;
function getTransporter() {
  if (!isSmtpConfigured) return null;
  if (!transporter) {
    transporter = nodemailer.createTransport({
      host: env.smtp.host,
      port: env.smtp.port,
      secure: env.smtp.port === 465,
      auth: {
        user: env.smtp.user,
        pass: env.smtp.pass,
      },
    });
  }
  return transporter;
}

export async function sendEmail({ to, subject, text, html }) {
  const mailer = getTransporter();
  if (!mailer) {
    console.log(`\n[DEV EMAIL FALLBACK]\nTo: ${to}\nSubject: ${subject}\n${text}\n`);
    return { delivered: false, devMode: true };
  }

  await mailer.sendMail({
    from: env.smtp.from,
    to,
    subject,
    text,
    html,
  });

  return { delivered: true, devMode: false };
}
