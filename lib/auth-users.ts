import { createAdminClient } from '@/lib/supabase/admin';

export async function findAuthUserByEmail(email: string) {
  const admin = createAdminClient();

  const { data: row } = await admin.from('users').select('id').eq('email', email).maybeSingle();
  if (row) {
    const { data } = await admin.auth.admin.getUserById(row.id);
    if (data?.user) return data.user;
  }

  // Fallback: auth.users mein seedha dhundo
  for (let page = 1; page <= 20; page++) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 1000 });
    if (error || !data) return null;
    const found = data.users.find((u) => u.email?.toLowerCase() === email);
    if (found) return found;
    if (data.users.length < 1000) return null;
  }
  return null;
}