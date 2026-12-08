'use client';

import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { ArrowLeft, Loader2, MailCheck } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { ApiError, postJson } from '@/lib/auth-client';
import { authErrorMessage } from '@/lib/auth-errors';

const OTP_LENGTH = 6;
const RESEND_SECONDS = 60;

type Props = {
  email: string;
  /** Code verify hone ke baad chalta hai (yahan login karwao). Error throw karo to toast dikhega. */
  onVerified: () => Promise<void> | void;
  onBack: () => void;
  backLabel?: string;
  /** true: code abhi bheja ja chuka hai (register). false: mount par naya code bhejo (login par unverified email) */
  alreadySent?: boolean;
};

const messageOf = (err: unknown) => (err instanceof ApiError ? err.message : authErrorMessage(err));

export default function OtpVerify({
  email,
  onVerified,
  onBack,
  backLabel = 'Use a different email',
  alreadySent = true,
}: Props) {
  const [digits, setDigits] = useState<string[]>(Array(OTP_LENGTH).fill(''));
  const [verifying, setVerifying] = useState(false);
  const [resending, setResending] = useState(false);
  const [cooldown, setCooldown] = useState(alreadySent ? RESEND_SECONDS : 0);
  const [error, setError] = useState('');
  const inputs = useRef<(HTMLInputElement | null)[]>([]);
  const submitting = useRef(false);
  const initialSend = useRef(false);

  useEffect(() => {
    inputs.current[0]?.focus();
  }, []);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  const sendCode = async () => {
    setResending(true);
    try {
      await postJson('/api/auth/otp/resend', { email });
      setCooldown(RESEND_SECONDS);
      toast.success(`A new code was sent to ${email}`);
    } catch (err) {
      toast.error(messageOf(err));
    } finally {
      setResending(false);
    }
  };

  // login par "email not confirmed" aaye to mount par naya code bhejo
  useEffect(() => {
    if (alreadySent || initialSend.current) return;
    initialSend.current = true;
    void sendCode();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const verify = async (code: string) => {
    if (code.length !== OTP_LENGTH || submitting.current) return;
    submitting.current = true;
    setVerifying(true);
    setError('');

    try {
      await postJson('/api/auth/otp/verify', { email, code });
    } catch (err) {
      const msg = messageOf(err);
      submitting.current = false;
      setVerifying(false);
      setError(msg);
      toast.error(msg);
      setDigits(Array(OTP_LENGTH).fill(''));
      inputs.current[0]?.focus();
      return;
    }

    toast.success('Email verified!');
    try {
      await onVerified(); // verifying true hi rehne do jab tak redirect ho
    } catch (err) {
      toast.error(authErrorMessage(err, 'Email verified, but sign-in failed. Please sign in manually.'));
      submitting.current = false;
      setVerifying(false);
    }
  };

  const handleChange = (i: number, value: string) => {
    const v = value.replace(/\D/g, '');
    if (!v) {
      setDigits((d) => {
        const n = [...d];
        n[i] = '';
        return n;
      });
      return;
    }
    // paste / autofill: multiple digits ek saath
    const chars = v.slice(0, OTP_LENGTH - i).split('');
    const next = [...digits];
    chars.forEach((c, k) => (next[i + k] = c));
    setDigits(next);
    inputs.current[Math.min(i + chars.length, OTP_LENGTH - 1)]?.focus();
    if (next.every(Boolean)) void verify(next.join(''));
  };

  const handleKeyDown = (i: number, e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !digits[i] && i > 0) inputs.current[i - 1]?.focus();
    if (e.key === 'ArrowLeft' && i > 0) inputs.current[i - 1]?.focus();
    if (e.key === 'ArrowRight' && i < OTP_LENGTH - 1) inputs.current[i + 1]?.focus();
  };

  return (
    <div className="space-y-6">
      <div className="text-center">
        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-blue-50 dark:bg-blue-500/10">
          <MailCheck size={22} className="text-blue-600 dark:text-blue-400" />
        </div>
        <h2 className="text-2xl font-semibold text-slate-900 dark:text-white">Verify your email</h2>
        <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
          We sent a {OTP_LENGTH}-digit code to{' '}
          <span className="font-medium text-slate-900 dark:text-white">{email}</span>
        </p>
      </div>

      <div className="flex justify-center gap-2" role="group" aria-label="Verification code">
        {digits.map((d, i) => (
          <input
            key={i}
            ref={(el) => {
              inputs.current[i] = el;
            }}
            value={d}
            onChange={(e) => handleChange(i, e.target.value)}
            onKeyDown={(e) => handleKeyDown(i, e)}
            onFocus={(e) => e.target.select()}
            inputMode="numeric"
            autoComplete={i === 0 ? 'one-time-code' : 'off'}
            aria-label={`Digit ${i + 1}`}
            disabled={verifying}
            className="h-12 w-10 rounded-lg border border-slate-200 bg-slate-50 text-center text-lg font-semibold text-slate-900 transition-colors focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 disabled:opacity-60 sm:w-11 dark:border-white/10 dark:bg-white/[0.04] dark:text-white"
          />
        ))}
      </div>

      {error && (
        <p role="alert" className="text-center text-sm text-red-600 dark:text-red-400">
          {error}
        </p>
      )}

      <Button
        type="button"
        onClick={() => verify(digits.join(''))}
        disabled={verifying || digits.some((d) => !d)}
        className="w-full rounded-lg bg-blue-600 py-3 font-semibold text-white shadow-sm transition-colors hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {verifying ? (
          <span className="flex items-center justify-center gap-2">
            <Loader2 size={16} className="animate-spin" /> Verifying...
          </span>
        ) : (
          'Verify email'
        )}
      </Button>

      <div className="flex flex-col items-center gap-2 text-sm">
        <button
          type="button"
          onClick={sendCode}
          disabled={cooldown > 0 || resending || verifying}
          className="font-medium text-blue-600 hover:text-blue-700 disabled:cursor-not-allowed disabled:text-slate-400 dark:text-blue-400"
        >
          {resending ? 'Sending...' : cooldown > 0 ? `Resend code in ${cooldown}s` : 'Resend code'}
        </button>
        <button
          type="button"
          onClick={onBack}
          disabled={verifying}
          className="flex items-center gap-1 text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
        >
          <ArrowLeft size={14} /> {backLabel}
        </button>
      </div>
    </div>
  );
}