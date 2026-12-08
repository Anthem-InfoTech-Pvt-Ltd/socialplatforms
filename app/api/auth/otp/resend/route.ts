import { NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { issueOtp, normalizeEmail, OtpError } from '@/lib/otp';
import { findAuthUserByEmail } from '@/lib/auth-users';

export const runtime = 'nodejs';

export async function POST(req: Request) {
    let body: { email?: string };
    try {
        body = await req.json();
    } catch {
        return NextResponse.json({ error: 'Invalid request.' }, { status: 400 });
    }

    const email = normalizeEmail(body.email ?? '');
    if (!email) return NextResponse.json({ error: 'Email is required.' }, { status: 400 });

    const admin = createAdminClient();

    // Sirf unverified account ko code bhejo; baaki sabko same "ok" jawab (email enumeration se bachne ke liye)
    const user = await findAuthUserByEmail(email);
    if (!user || user.email_confirmed_at) return NextResponse.json({ ok: true });

    try {
        await issueOtp(email, (user.user_metadata?.name as string | undefined) ?? undefined);
    } catch (e) {
        if (e instanceof OtpError) return NextResponse.json({ error: e.message }, { status: e.status });
        console.error('[resend] unexpected', e);
        return NextResponse.json({ error: 'Something went wrong. Please try again.' }, { status: 500 });
    }

    return NextResponse.json({ ok: true });
}