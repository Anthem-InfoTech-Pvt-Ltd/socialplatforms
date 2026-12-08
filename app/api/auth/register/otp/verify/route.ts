import { NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { normalizeEmail, OTP_MAX_ATTEMPTS, verifyCode } from '@/lib/otp';

export const runtime = 'nodejs';

const fail = (error: string, status: number) => NextResponse.json({ error }, { status });

export async function POST(req: Request) {
  let body: { email?: string; code?: string };
  try {
    body = await req.json();
  } catch {
    return fail('Invalid request.', 400);
  }

  const email = normalizeEmail(body.email ?? '');
  const code = (body.code ?? '').trim();
  if (!email || !/^\d{6}$/.test(code)) return fail('Please enter the 6-digit code.', 400);

  const admin = createAdminClient();
  const { data: row } = await admin.from('email_otps').select('*').eq('email', email).maybeSingle();

  if (!row) return fail('This code has expired. Please request a new one.', 400);

  if (new Date(row.expires_at).getTime() < Date.now()) {
    await admin.from('email_otps').delete().eq('email', email);
    return fail('This code has expired. Please request a new one.', 400);
  }

  if (row.attempts >= OTP_MAX_ATTEMPTS) {
    await admin.from('email_otps').delete().eq('email', email);
    return fail('Too many incorrect attempts. Please request a new code.', 429);
  }

  if (!verifyCode(email, code, row.code_hash)) {
    const attempts = row.attempts + 1;
    await admin.from('email_otps').update({ attempts }).eq('email', email);
    const left = OTP_MAX_ATTEMPTS - attempts;
    return fail(
      left > 0 ? `Incorrect code. ${left} attempt${left === 1 ? '' : 's'} left.` : 'Too many incorrect attempts. Please request a new code.',
      400
    );
  }

  const { data: profile } = await admin.from('users').select('id').eq('email', email).maybeSingle();
  if (!profile) return fail('Account not found. Please sign up again.', 404);

  const { error } = await admin.auth.admin.updateUserById(profile.id, { email_confirm: true });
  if (error) {
    console.error('[verify] confirm failed', error);
    return fail('Could not verify your email. Please try again.', 500);
  }

  await admin.from('email_otps').delete().eq('email', email);
  return NextResponse.json({ ok: true });
}