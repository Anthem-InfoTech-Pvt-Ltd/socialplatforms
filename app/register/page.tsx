'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import Link from 'next/link';
import { AnimatePresence, motion } from 'motion/react';
import { toast } from 'sonner';
import { useAuth } from '@/store/AuthContext';
import { Button } from '@/components/ui/button';
import OtpVerify from '@/components/auth/OtpVerify';
import { GlowingEffect } from '@/components/ui/glowing-effect';
import { BackgroundCubesGrid } from '@/components/ui/background-cubes-grid';
import { ApiError, postJson } from '@/lib/auth-client';
import { authErrorMessage } from '@/lib/auth-errors';
import { ArrowRight, Check, Eye, EyeOff, Loader2, Lock, Mail, User, X } from 'lucide-react';

const APP_NAME = 'Social Posts';

const fieldWrap =
  'group flex items-center gap-2.5 rounded-xl border border-line bg-white px-3.5 py-3 transition-all hover:border-navy/40 focus-within:border-navy focus-within:ring-4 focus-within:ring-brand/30';
const labelCls = 'mb-1.5 block text-sm font-medium text-navy/80';
const inputCls =
  'auth-input w-full bg-transparent text-sm text-navy placeholder:text-navy/35 focus:outline-none';
const iconCls = 'shrink-0 text-navy/35 transition-colors group-focus-within:text-navy';
const eyeBtn =
  'shrink-0 rounded text-navy/40 transition-colors hover:text-navy focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand';
const primaryBtn =
  'group relative h-auto w-full overflow-hidden rounded-xl bg-navy py-3.5 text-sm font-semibold text-white shadow-lg shadow-navy/25 transition-all duration-300 hover:-translate-y-0.5 hover:bg-navy-soft hover:shadow-xl hover:shadow-navy/30 active:translate-y-0 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:translate-y-0';

const STRENGTH = [
  { label: 'Too weak', bar: 'bg-red-500', text: 'text-red-500' },
  { label: 'Weak', bar: 'bg-orange-500', text: 'text-orange-500' },
  { label: 'Okay', bar: 'bg-yellow-500', text: 'text-yellow-600' },
  { label: 'Good', bar: 'bg-lime-500', text: 'text-lime-600' },
  { label: 'Strong', bar: 'bg-emerald-500', text: 'text-emerald-600' },
];

const PERKS = [
  'Connect multiple accounts on every platform',
  'Write once, customize for each platform',
  'Generate drafts with AI and reuse saved texts',
];

const LOGOS = ['linkedin', 'instagram', 'facebook', 'threads'];

export default function RegisterPage() {
  const router = useRouter();
  const { login, isAuthenticated } = useAuth();
  const [step, setStep] = useState<'form' | 'otp'>('form');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const fallbackTimer = useRef<number | undefined>(undefined);

  const normalizedEmail = email.trim().toLowerCase();

  useEffect(() => {
    if (isAuthenticated) router.replace('/dashboard');
  }, [isAuthenticated, router]);

  useEffect(() => () => window.clearTimeout(fallbackTimer.current), []);

  const score = useMemo(() => {
    if (!password) return 0;
    let s = 0;
    if (password.length >= 6) s++;
    if (password.length >= 10) s++;
    if (/[a-z]/.test(password) && /[A-Z]/.test(password)) s++;
    if (/\d/.test(password) && /[^A-Za-z0-9]/.test(password)) s++;
    return s;
  }, [password]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;

    if (password !== confirmPassword) {
      toast.error('Passwords do not match');
      return;
    }
    if (password.length < 6) {
      toast.error('Password must be at least 6 characters');
      return;
    }

    setSubmitting(true);
    const toastId = toast.loading('Creating your account...');
    try {
      await postJson('/api/auth/register', { name: name.trim(), email: normalizedEmail, password });
      toast.success('Account created! Enter the code we emailed you.', { id: toastId });
      setStep('otp');
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : authErrorMessage(err, 'Registration failed'), {
        id: toastId,
      });
    } finally {
      setSubmitting(false);
    }
  };

  // OTP verify hone ke baad login karo, taaki AuthContext ka session set ho
  const finishSignIn = async () => {
    await login(normalizedEmail, password);
    router.replace('/dashboard');
    fallbackTimer.current = window.setTimeout(() => {
      if (window.location.pathname !== '/dashboard') window.location.assign('/dashboard');
    }, 2500);
  };

  return (
    <main className="relative min-h-dvh overflow-hidden bg-navy text-white">
      <BackgroundCubesGrid
        className="opacity-60 [mask-image:radial-gradient(ellipse_at_65%_45%,black_25%,transparent_80%)]"
        cellSize={120}
        gap={0.03}
        topColor="#10243a"
        leftColor="#1b3853"
        rightColor="#16314b"
        glowColor="#2f5f86"
        glow={0.25}
        amplitude={0.5}
        idleRipples={false}
      />
      <div className="pointer-events-none absolute -right-48 top-0 size-[44rem] rounded-full border border-white/[0.06]" />
      <div className="pointer-events-none absolute -right-24 top-24 size-[34rem] rounded-full border border-white/[0.06]" />

      <div className="pointer-events-none relative z-10 mx-auto grid min-h-dvh w-full max-w-6xl items-center gap-12 px-4 py-10 lg:grid-cols-2">
        {/* left: branding */}
        <div>
          <Link href="/" className="pointer-events-auto inline-flex items-center gap-2.5">
            <Image
              src="/image/logo.png"
              alt={`${APP_NAME} logo`}
              width={120}
              height={32}
              priority
              style={{ width: 'auto', height: '36px' }}
            />
            <span className="text-xl font-semibold tracking-tight">
              Social <span className="text-brand">Posts</span>
            </span>
          </Link>

          <div className="mt-14 hidden lg:block">
            <motion.span
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="inline-flex items-center gap-2 rounded-full border border-white/20 px-4 py-2 text-[11px] font-semibold uppercase tracking-[0.2em] text-brand"
            >
              <span className="size-1.5 rounded-full bg-brand" />
              Get started free
            </motion.span>

            <motion.h1
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1, duration: 0.7 }}
              className="mt-7 text-5xl font-bold leading-[1.05] tracking-tighter"
            >
              Create once.
              <br />
              <span className="text-brand">Share everywhere.</span>
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2, duration: 0.7 }}
              className="mt-5 max-w-md text-lg leading-relaxed text-white/70"
            >
              Connect your social accounts and post to all of them in one go.
            </motion.p>

            <ul className="mt-8 space-y-3.5 text-sm text-white/80">
              {PERKS.map((t, i) => (
                <motion.li
                  key={t}
                  initial={{ opacity: 0, x: -16 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.35 + i * 0.1 }}
                  className="flex items-center gap-3"
                >
                  <span className="flex size-5 items-center justify-center rounded-full bg-brand/20 text-brand">
                    <Check className="size-3" />
                  </span>
                  {t}
                </motion.li>
              ))}
            </ul>

            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.7 }}
              className="mt-10 flex items-center gap-4"
            >
              <div className="flex -space-x-2">
                {LOGOS.map((l) => (
                  <span
                    key={l}
                    className="flex size-9 items-center justify-center rounded-full bg-white ring-2 ring-navy transition-transform hover:-translate-y-1"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={`/platforms/${l}.svg`} alt={l} width={18} height={18} />
                  </span>
                ))}
              </div>
              <p className="text-xs text-white/55">LinkedIn, Instagram, Facebook, Threads and more</p>
            </motion.div>
          </div>
        </div>

        {/* right: card */}
        <motion.div
          initial={{ opacity: 0, y: 32 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15, duration: 0.7 }}
          className="pointer-events-auto mx-auto w-full max-w-md"
        >
          <div className="relative rounded-3xl border border-white/10 bg-white/[0.06] p-2 backdrop-blur md:p-3">
            <GlowingEffect spread={40} glow disabled={false} proximity={64} inactiveZone={0.01} borderWidth={3} />
            <div className="relative rounded-2xl bg-[#f2f7fb] p-7 text-navy shadow-2xl shadow-black/30">
              <AnimatePresence mode="wait" initial={false}>
                {step === 'otp' ? (
                  <motion.div
                    key="otp"
                    initial={{ opacity: 0, x: 24 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -24 }}
                    transition={{ duration: 0.25 }}
                  >
                    <OtpVerify email={normalizedEmail} onVerified={finishSignIn} onBack={() => setStep('form')} />
                  </motion.div>
                ) : (
                  <motion.div
                    key="form"
                    initial={{ opacity: 0, x: -24 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 24 }}
                    transition={{ duration: 0.25 }}
                  >
                    <div className="mb-6">
                      <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-navy/50">
                        Create account
                      </p>
                      <h2 className="mt-2 text-2xl font-semibold">Create your account</h2>
                      <p className="mt-1 text-sm text-navy/60">Start posting to all your social accounts</p>
                    </div>

                    <form onSubmit={handleSubmit} className="space-y-5">
                      <div>
                        <label htmlFor="name" className={labelCls}>Full Name</label>
                        <div className={fieldWrap}>
                          <User size={16} className={iconCls} />
                          <input
                            id="name"
                            name="name"
                            type="text"
                            autoComplete="name"
                            autoFocus
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            className={inputCls}
                            placeholder="Enter your name"
                            required
                          />
                        </div>
                      </div>

                      <div>
                        <label htmlFor="email" className={labelCls}>Email</label>
                        <div className={fieldWrap}>
                          <Mail size={16} className={iconCls} />
                          <input
                            id="email"
                            name="email"
                            type="email"
                            autoComplete="email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            className={inputCls}
                            placeholder="you@example.com"
                            required
                          />
                        </div>
                      </div>

                      <div>
                        <label htmlFor="password" className={labelCls}>Password</label>
                        <div className={fieldWrap}>
                          <Lock size={16} className={iconCls} />
                          <input
                            id="password"
                            name="password"
                            type={showPassword ? 'text' : 'password'}
                            autoComplete="new-password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            className={inputCls}
                            placeholder="At least 6 characters"
                            required
                          />
                          <button
                            type="button"
                            onClick={() => setShowPassword((p) => !p)}
                            className={eyeBtn}
                            aria-label={showPassword ? 'Hide password' : 'Show password'}
                          >
                            {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                          </button>
                        </div>

                        {password && (
                          <div className="mt-2" aria-live="polite">
                            <div className="flex gap-1.5">
                              {[1, 2, 3, 4].map((i) => (
                                <div
                                  key={i}
                                  className={`h-1 flex-1 rounded-full transition-colors duration-300 ${
                                    i <= score ? STRENGTH[score].bar : 'bg-navy/10'
                                  }`}
                                />
                              ))}
                            </div>
                            <p className={`mt-1 text-xs ${STRENGTH[score].text}`}>{STRENGTH[score].label}</p>
                          </div>
                        )}
                      </div>

                      <div>
                        <label htmlFor="confirm" className={labelCls}>Confirm Password</label>
                        <div className={fieldWrap}>
                          <Lock size={16} className={iconCls} />
                          <input
                            id="confirm"
                            name="confirm"
                            type={showConfirmPassword ? 'text' : 'password'}
                            autoComplete="new-password"
                            value={confirmPassword}
                            onChange={(e) => setConfirmPassword(e.target.value)}
                            className={inputCls}
                            placeholder="Re-enter your password"
                            required
                          />
                          <button
                            type="button"
                            onClick={() => setShowConfirmPassword((p) => !p)}
                            className={eyeBtn}
                            aria-label={showConfirmPassword ? 'Hide password' : 'Show password'}
                          >
                            {showConfirmPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                          </button>
                        </div>

                        {confirmPassword && (
                          <p
                            className={`mt-1.5 flex items-center gap-1 text-xs ${
                              password === confirmPassword ? 'text-emerald-600' : 'text-red-500'
                            }`}
                            aria-live="polite"
                          >
                            {password === confirmPassword ? (
                              <><Check size={12} /> Passwords match</>
                            ) : (
                              <><X size={12} /> Passwords don&apos;t match</>
                            )}
                          </p>
                        )}
                      </div>

                      <Button
                        type="submit"
                        disabled={submitting || !name || !email || !password || !confirmPassword}
                        className={primaryBtn}
                      >
                        <span className="pointer-events-none absolute inset-y-0 -left-1/3 w-1/3 -skew-x-12 bg-white/20 transition-transform duration-700 group-hover:translate-x-[450%]" />
                        {submitting ? (
                          <span className="relative flex items-center justify-center gap-2">
                            <Loader2 size={16} className="animate-spin" /> Creating your account...
                          </span>
                        ) : (
                          <span className="relative flex items-center justify-center gap-2">
                            Sign Up
                            <ArrowRight size={16} className="transition-transform duration-300 group-hover:translate-x-1" />
                          </span>
                        )}
                      </Button>

                      <p className="text-center text-xs text-navy/55">
                        By signing up, you agree to our{' '}
                        <Link href="/privacy" className="underline underline-offset-2 transition-colors hover:text-navy">
                          Privacy Policy
                        </Link>
                        .
                      </p>
                    </form>

                    <p className="mt-6 text-center text-sm text-navy/65">
                      Already have an account?{' '}
                      <Link
                        href="/login"
                        className="font-semibold text-navy underline-offset-4 transition-all hover:underline"
                      >
                        Sign In
                      </Link>
                    </p>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>

          <p className="mt-6 text-center text-xs text-white/45">
            © {new Date().getFullYear()} Anthem Infotech Private Limited. All rights reserved.
          </p>
        </motion.div>
      </div>
    </main>
  );
}