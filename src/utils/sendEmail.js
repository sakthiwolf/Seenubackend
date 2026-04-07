const nodemailer = require('nodemailer');
require('dotenv').config();

function getSmtpAuth() {
    const user =
        process.env.EMAIL_USER ||
        process.env.SMTP_USER ||
        '';
    const passRaw =
        process.env.EMAIL_PASSWORD ||
        process.env.SMTP_PASS ||
        process.env.GMAIL_APP_PASSWORD ||
        '';
    const pass = typeof passRaw === 'string' ? passRaw.replace(/\s/g, '') : '';

    if (!user || !pass) {
        throw new Error(
            'Email is not configured. Add EMAIL_USER and EMAIL_PASSWORD to backend/.env. For Gmail, use an App Password (Google Account → Security → 2-Step Verification → App passwords), not your normal password.'
        );
    }

    return { user, pass };
}

function normalizeRecipients(to) {
    if (Array.isArray(to)) {
        return to
            .map((email) => String(email || '').trim())
            .filter(Boolean)
            .join(', ');
    }

    if (typeof to === 'string') {
        return to
            .split(',')
            .map((email) => email.trim())
            .filter(Boolean)
            .join(', ');
    }

    return '';
}

async function sendVerificationEmail(to, subject, text) {
    const auth = getSmtpAuth();
    const transporter = nodemailer.createTransport({
        host: 'smtp.gmail.com',
        port: 465,
        secure: true,
        auth,
    });

    const from = process.env.EMAIL_FROM || auth.user;
    const recipients = normalizeRecipients(to);

    if (!recipients) {
        throw new Error('No recipient email provided.');
    }

    await transporter.sendMail({
        from,
        to: recipients,
        subject,
        text,
    });
}

module.exports = { sendVerificationEmail };
