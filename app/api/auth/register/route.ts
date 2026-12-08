import { NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { issueOtp, normalizeEmail, OtpError } from '@/lib/otp';
import { findAuthUserByEmail } from '@/lib/auth-users';

export const runtime = 'nodejs';

const fail = (error: string, status: number) => NextResponse.json({ error }, { status });

export async function POST(req: Request) {
    let body: { name?: string; email?: string; password?: string };
    try {
        body = await req.json();
    } catch {
        return fail('Invalid request.', 400);
    }

    const name = body.name?.trim() ?? '';
    const email = normalizeEmail(body.email ?? '');
    const password = body.password ?? '';

    if (!name) return fail('Please enter your name.', 400);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return fail('Please enter a valid email address.', 400);
    if (password.length < 6) return fail('Password must be at least 6 characters.', 400);

    const admin = createAdminClient();
    const metadata = { name, full_name: name };

    const { data: created, error: createError } = await admin.auth.admin.createUser({
        email,
        password,
        email_confirm: false, // verify hone tak login nahi hoga, Supabase koi mail nahi bhejta
        user_metadata: metadata,
    });

    let userId = created?.user?.id;

    if (createError) {
        const exists =
            createError.code === 'email_exists' || /already.*registered|already been registered/i.test(createError.message);
        if (!exists) {
            console.error('[register] createUser failed', createError);
            return fail('Could not create your account. Please try again.', 500);
        }

        const existingUser = await findAuthUserByEmail(email);
        if (!existingUser || existingUser.email_confirmed_at) {
            return fail('An account with this email already exists. Try signing in instead.', 409);
        }

        // Pehle signup kiya tha par verify nahi hua: naya password/name set karo aur code dobara bhejo
        await admin.auth.admin.updateUserById(existingUser.id, { password, user_metadata: metadata });
        userId = existingUser.id;
    } else {
        // public.users ki row (agar trigger ne pehle hi bana di hai to ye ignore ho jayegi)
        const { error: profileError } = await admin
            .from('users')
            .upsert({ id: userId, email, name, role: 'marketing_user' }, { onConflict: 'id', ignoreDuplicates: true });
        if (profileError) console.error('[register] profile upsert failed', profileError);
    }

    try {
        await issueOtp(email, name);
    } catch (e) {
        if (e instanceof OtpError) {
            if (e.kind === 'COOLDOWN') return NextResponse.json({ ok: true, userId }); // code abhi bheja ja chuka hai
            return fail(e.message, e.status);
        }
        console.error('[register] unexpected', e);
        return fail('Something went wrong. Please try again.', 500);
    }

    return NextResponse.json({ ok: true });
}