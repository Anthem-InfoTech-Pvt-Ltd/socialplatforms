// lib/auth-errors.ts
function getMessage(err: unknown): string {
  if (err instanceof Error) return err.message;
  if (typeof err === 'string') return err;
  if (err && typeof err === 'object' && 'message' in err) {
    return String((err as { message?: unknown }).message ?? '');
  }
  return '';
}

export function isEmailNotConfirmed(err: unknown): boolean {
  return /email not confirmed|not confirmed/i.test(getMessage(err));
}

export function authErrorMessage(err: unknown, fallback = 'Something went wrong. Please try again.'): string {
  const message = getMessage(err);
  const m = message.toLowerCase();
  if (!m) return fallback;
  if (m.includes('invalid login credentials')) return 'Incorrect email or password.';
  if (m.includes('already registered') || m.includes('already exists'))
    return 'An account with this email already exists. Try signing in instead.';
  if (m.includes('not confirmed')) return 'Please verify your email before signing in.';
  if (m.includes('rate limit') || m.includes('too many') || m.includes('security purposes'))
    return 'Too many attempts. Please wait a minute and try again.';
  if (m.includes('failed to fetch') || m.includes('network'))
    return 'Network error. Check your connection and try again.';
  return message || fallback;
}

export function otpErrorMessage(err: unknown): string {
  const m = getMessage(err).toLowerCase();
  if (m.includes('expired') || m.includes('invalid'))
    return 'That code is invalid or has expired. Please request a new one.';
  return authErrorMessage(err);
}