import { createHmac, randomInt, timingSafeEqual } from 'crypto';
import { createAdminClient } from '@/lib/supabase/admin';
import { sendOtpEmail } from '@/lib/mailer';

export const OTP_TTL_MS = 10 * 60 * 1000;
export const OTP_MAX_ATTEMPTS = 5;
export const OTP_RESEND_COOLDOWN_S = 60;

export class OtpError extends Error {
  kind: 'COOLDOWN' | 'DB' | 'MAIL';
  status: number;
  constructor(kind: 'COOLDOWN' | 'DB' | 'MAIL', message: string, status: number) {
    super(message);
    this.kind = kind;
    this.status = status;
  }
}

export const normalizeEmail = (e: string) => e.trim().toLowerCase();

export function hashCode(email: string, code: string) {
  const secret = process.env.OTP_SECRET;
  if (!secret) throw new Error('OTP_SECRET is not set');
  return createHmac('sha256', secret).update(`${email}:${code}`).digest('hex');
}

export function verifyCode(email: string, code: string, hash: string) {
  const a = Buffer.from(hashCode(email, code), 'hex');
  const b = Buffer.from(hash, 'hex');
  return a.length === b.length && timingSafeEqual(a, b);
}

/** Naya code banao, DB mein hash save karo aur email bhejo. */
export async function issueOtp(email: string, name?: string) {
  const admin = createAdminClient();

  const { data: existing } = await admin
    .from('email_otps')
    .select('last_sent_at')
    .eq('email', email)
    .maybeSingle();

  if (existing) {
    const elapsed = (Date.now() - new Date(existing.last_sent_at).getTime()) / 1000;
    if (elapsed < OTP_RESEND_COOLDOWN_S) {
      const wait = Math.ceil(OTP_RESEND_COOLDOWN_S - elapsed);
      throw new OtpError('COOLDOWN', `Please wait ${wait}s before requesting another code.`, 429);
    }
  }

  const code = String(randomInt(0, 1_000_000)).padStart(6, '0');

  const { error } = await admin.from('email_otps').upsert(
    {
      email,
      code_hash: hashCode(email, code),
      expires_at: new Date(Date.now() + OTP_TTL_MS).toISOString(),
      attempts: 0,
      last_sent_at: new Date().toISOString(),
    },
    { onConflict: 'email' }
  );
  if (error) {
    console.error('[otp] db error', error);
    throw new OtpError('DB', 'Could not create a verification code. Please try again.', 500);
  }

  try {
    await sendOtpEmail(email, code, name);
  } catch (e) {
    console.error('[otp] mail error', e); // asli SMTP error terminal / Vercel logs mein dikhega
    await admin.from('email_otps').delete().eq('email', email);
    throw new OtpError('MAIL', "We couldn't send the verification email. Please try again.", 502);
  }
}