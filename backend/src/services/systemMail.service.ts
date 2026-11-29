import nodemailer from "nodemailer";
import { env } from "../config/env.js";

function getTransporter() {
  if (!env.SYSTEM_SMTP_USER || !env.SYSTEM_SMTP_PASSWORD) {
    throw new Error("System SMTP is not configured. Set SYSTEM_SMTP_USER and SYSTEM_SMTP_PASSWORD.");
  }

  return nodemailer.createTransport({
    host: env.SYSTEM_SMTP_HOST,
    port: env.SYSTEM_SMTP_PORT,
    secure: env.SYSTEM_SMTP_PORT === 465,
    auth: {
      user: env.SYSTEM_SMTP_USER,
      pass: env.SYSTEM_SMTP_PASSWORD,
    },
  });
}

async function sendSystemEmail(to: string, subject: string, text: string, html: string) {
  if (!env.SYSTEM_SMTP_USER || !env.SYSTEM_SMTP_PASSWORD) {
    console.warn("[mail] system SMTP not configured; skipped:", subject);
    return;
  }
  const fromEmail = env.SYSTEM_SMTP_FROM_EMAIL || env.SYSTEM_SMTP_USER;
  const fromName = env.SYSTEM_SMTP_FROM_NAME || "MailFlow";
  const transporter = getTransporter();
  await transporter.sendMail({
    from: `"${fromName}" <${fromEmail}>`,
    to,
    subject,
    text,
    html,
  });
}

export async function sendVerificationEmail(to: string, fullName: string, code: string) {
  await sendSystemEmail(
    to,
    `${code} is your MailFlow verification code`,
    `Hi ${fullName || "there"},\n\nYour MailFlow verification code is: ${code}\n\nThis code expires in 5 minutes.\n\nIf you did not create a MailFlow account, you can ignore this email.`,
    `
      <div style="font-family: Arial, sans-serif; max-width: 560px; margin: 0 auto; color: #0f172a;">
        <h2 style="margin-bottom: 8px;">Your verification code</h2>
        <p>Hi ${fullName || "there"},</p>
        <p>Use this one-time code to verify your MailFlow account:</p>
        <p style="margin: 28px 0; text-align: center;">
          <span style="display:inline-block;background:#f8fafc;border:1px solid #e2e8f0;border-radius:12px;padding:14px 22px;font-size:32px;letter-spacing:8px;font-weight:700;color:#0f172a;">
            ${code}
          </span>
        </p>
        <p style="color:#64748b;font-size:13px;text-align:center;">This code expires in 5 minutes.</p>
      </div>
    `
  );
}

export async function sendUserNotificationEmail(opts: {
  to: string;
  fullName?: string | null;
  subject: string;
  title: string;
  body: string;
}) {
  const name = opts.fullName || "there";
  await sendSystemEmail(
    opts.to,
    opts.subject,
    `Hi ${name},\n\n${opts.body}\n\n— MailFlow`,
    `
      <div style="font-family: Arial, sans-serif; max-width: 560px; margin: 0 auto; color: #0f172a;">
        <h2 style="margin-bottom: 8px;">${opts.title}</h2>
        <p>Hi ${name},</p>
        <p style="white-space: pre-line; line-height: 1.5;">${opts.body}</p>
        <p style="color:#64748b;font-size:13px;margin-top:24px;">— MailFlow</p>
      </div>
    `
  );
}
