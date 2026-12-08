import nodemailer from 'nodemailer';

const APP_NAME = 'SocialPosts';
let transporter: nodemailer.Transporter | null = null;

function getTransporter() {
  if (!transporter) {
    const port = Number(process.env.SMTP_PORT ?? 465);
    transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port,
      secure: port === 465,
      auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
    });
  }
  return transporter;
}

export async function sendOtpEmail(to: string, code: string, name?: string) {
  const greeting = name ? `Hi ${name},` : 'Hi,';
  await getTransporter().sendMail({
    from: process.env.SMTP_FROM ?? process.env.SMTP_USER,
    to,
    subject: `${code} is your ${APP_NAME} verification code`,
    text: `${greeting}\n\nYour verification code is ${code}. It expires in 10 minutes.\n\nIf you didn't sign up, you can ignore this email.`,
    html: `
      <div style="font-family:Arial,sans-serif;max-width:420px;margin:0 auto;padding:24px;color:#0f172a">
        <h2 style="margin:0 0 8px">Confirm your email</h2>
        <p style="margin:0 0 16px;color:#475569">${greeting} use this code to finish signing up for ${APP_NAME}:</p>
        <div style="font-size:32px;font-weight:700;letter-spacing:8px;background:#f1f5f9;border-radius:8px;padding:16px;text-align:center">${code}</div>
        <p style="margin:16px 0 0;color:#64748b;font-size:13px">This code expires in 10 minutes. If you didn't sign up, you can ignore this email.</p>
      </div>`,
  });
}