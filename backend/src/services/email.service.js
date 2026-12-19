import nodemailer from 'nodemailer';
import ApiError from '../utils/ApiError.js';
import { env } from '../config/env.js';

const escapeHtml = (value = '') =>
    String(value)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');

const getSmtpConfig = () => {
    const user = (env.SMTP_USER || env.EMAIL_USER || '').trim();
    const pass = (env.SMTP_PASS || env.EMAIL_PASS || '').trim();
    const host = (env.SMTP_HOST || '').trim();
    const port = Number(env.SMTP_PORT || 587);
    const secure = env.SMTP_SECURE === 'true' || port === 465;

    if (!user || !pass) return null;

    return {
        ...(host ? { host, port, secure } : { service: 'gmail' }),
        auth: { user, pass },
        connectionTimeout: 8000,
        greetingTimeout: 8000,
        socketTimeout: 10000
    };
};

let cachedTransporter = null;
const getTransporter = () => {
    if (cachedTransporter) return cachedTransporter;
    const smtpCfg = getSmtpConfig();
    if (!smtpCfg) return null;
    cachedTransporter = nodemailer.createTransport(smtpCfg);
    return cachedTransporter;
};

const resolveFromAddress = () => {
    const explicitFrom = (env.SMTP_FROM || env.EMAIL_FROM || '').trim();
    if (explicitFrom) return explicitFrom;
    const user = (env.SMTP_USER || env.EMAIL_USER || '').trim();
    if (user) return `"Wizz-Me Security" <${user}>`;
    return 'Wizz-Me <onboarding@resend.dev>';
};

/**
 * Sends a transactional email via Resend API or SMTP (Nodemailer).
 * In local non-production environments without mail credentials, logs cleanly as a dev fallback.
 */
export const sendTransactionalEmail = async ({ to, subject, html, text, devMeta }) => {
    const resendKey = (env.RESEND_API_KEY || '').trim();
    const from = resolveFromAddress();

    if (resendKey) {
        const res = await fetch('https://api.resend.com/emails', {
            method: 'POST',
            headers: {
                Authorization: `Bearer ${resendKey}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                from,
                to: [to],
                subject,
                html,
                text
            }),
            signal: AbortSignal.timeout(8000)
        });

        if (!res.ok) {
            const errText = await res.text().catch(() => '');
            throw new ApiError(502, `Email provider failed (${res.status}): ${errText.slice(0, 120)}`);
        }
        return { delivered: true, provider: 'resend' };
    }

    const transporter = getTransporter();
    if (transporter) {
        await transporter.sendMail({
            from,
            to,
            subject,
            text,
            html
        });
        return { delivered: true, provider: 'smtp' };
    }

    if (env.NODE_ENV !== 'production') {
        console.log(`\n[DEV EMAIL FALLBACK] To: ${to} | Subject: ${subject}${devMeta ? ` | ${devMeta}` : ''}\n`);
        return { delivered: false, devFallback: true };
    }

    throw new ApiError(
        503,
        'Email delivery service is not configured. Configure RESEND_API_KEY or SMTP credentials on the server.'
    );
};

export const sendPasswordResetOtpEmail = async ({ to, name, otp, expiresMinutes = 15 }) => {
    const safeName = escapeHtml(name || 'there');
    const safeOtp = escapeHtml(otp);
    const subject = 'Wizz-Me Password Reset Verification Code';

    const text = [
        `Hi ${name || 'there'},`,
        '',
        `Use this 6-digit OTP code to reset your Wizz-Me password: ${otp}`,
        '',
        `This code expires in ${expiresMinutes} minutes.`,
        'If you did not request a password reset, you can safely ignore this email.',
        '',
        '— Wizz-Me Security Team'
    ].join('\n');

    const html = `
        <div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;max-width:520px;margin:0 auto;padding:32px 24px;background:#ffffff;color:#111827;border:1px solid #e5e7eb;border-radius:16px;">
            <p style="font-size:12px;font-weight:700;letter-spacing:1.4px;text-transform:uppercase;color:#6b7280;margin:0 0 8px;">Wizz-Me Account Security</p>
            <h1 style="font-size:22px;font-weight:700;margin:0 0 12px;color:#111827;">Reset your password</h1>
            <p style="font-size:14px;line-height:1.6;color:#4b5563;margin:0 0 24px;">
                Hi ${safeName},<br/>Enter the verification code below to confirm your identity and set a new Wizz-Me password.
            </p>
            <div style="background:#f3f4f6;border:1px solid #e5e7eb;border-radius:14px;padding:18px;text-align:center;margin:0 0 24px;">
                <span style="font-family:'SFMono-Regular',Consolas,monospace;font-size:32px;font-weight:700;letter-spacing:8px;color:#111827;">${safeOtp}</span>
            </div>
            <p style="font-size:13px;line-height:1.5;color:#6b7280;margin:0 0 8px;">
                This code expires in <strong>${expiresMinutes} minutes</strong> and can only be used once.
            </p>
            <p style="font-size:12px;line-height:1.5;color:#9ca3af;margin:0;">
                If you didn't request a password reset, please ignore this message—your password will remain unchanged.
            </p>
        </div>
    `;

    return sendTransactionalEmail({
        to,
        subject,
        text,
        html,
        devMeta: `OTP: ${otp}`
    });
};

export const sendEmailVerificationOtpEmail = async ({ to, name, otp, expiresMinutes = 15 }) => {
    const safeName = escapeHtml(name || 'there');
    const safeOtp = escapeHtml(otp);
    const subject = 'Verify your Wizz-Me email address';

    const text = [
        `Hi ${name || 'there'},`,
        '',
        `Your Wizz-Me email verification code is: ${otp}`,
        '',
        `This code expires in ${expiresMinutes} minutes.`,
        '— Wizz-Me Team'
    ].join('\n');

    const html = `
        <div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;max-width:520px;margin:0 auto;padding:32px 24px;background:#ffffff;color:#111827;border:1px solid #e5e7eb;border-radius:16px;">
            <p style="font-size:12px;font-weight:700;letter-spacing:1.4px;text-transform:uppercase;color:#6b7280;margin:0 0 8px;">Wizz-Me Verification</p>
            <h1 style="font-size:22px;font-weight:700;margin:0 0 12px;color:#111827;">Verify your email</h1>
            <p style="font-size:14px;line-height:1.6;color:#4b5563;margin:0 0 24px;">
                Hi ${safeName},<br/>Use the 6-digit code below to verify your email address on Wizz-Me.
            </p>
            <div style="background:#f3f4f6;border:1px solid #e5e7eb;border-radius:14px;padding:18px;text-align:center;margin:0 0 24px;">
                <span style="font-family:'SFMono-Regular',Consolas,monospace;font-size:32px;font-weight:700;letter-spacing:8px;color:#111827;">${safeOtp}</span>
            </div>
            <p style="font-size:13px;line-height:1.5;color:#6b7280;margin:0;">
                This code expires in <strong>${expiresMinutes} minutes</strong>.
            </p>
        </div>
    `;

    return sendTransactionalEmail({
        to,
        subject,
        text,
        html,
        devMeta: `OTP: ${otp}`
    });
};
