const nodemailer = require('nodemailer');

let smtp;

function mailAvailable() {
  return Boolean(process.env.SMTP_URL && process.env.MAIL_FROM && process.env.CLIENT_URL);
}

async function sendAccountLink(to, kind, token, subject, instruction) {
  smtp ||= nodemailer.createTransport(process.env.SMTP_URL);
  const link = new URL('/', process.env.CLIENT_URL);
  link.hash = new URLSearchParams({ [kind]: token }).toString();
  await smtp.sendMail({
    from: process.env.MAIL_FROM,
    to,
    subject,
    text: `${instruction}\n\n${link}\n\nIf you didn't request this, you can ignore this email.`
  });
}

const sendResetEmail = (to, token) => sendAccountLink(to, 'reset', token, 'Reset your TypeSlayer password',
  'Reset your password using this one-time link. It expires in 30 minutes.');
const sendVerificationEmail = (to, token) => sendAccountLink(to, 'verify', token, 'Verify your TypeSlayer email address',
  'Verify your email address using this one-time link. It expires in 24 hours.');

module.exports = { mailAvailable, sendResetEmail, sendVerificationEmail };
