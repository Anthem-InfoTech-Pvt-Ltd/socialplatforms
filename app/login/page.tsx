'use client';

import { useEffect, useRef, useState } from 'react';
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
import { authErrorMessage, isEmailNotConfirmed } from '@/lib/auth-errors';
import { ArrowRight, Check, Eye, EyeOff, Loader2, Lock, Mail } from 'lucide-react';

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

const PERKS = [
  'Publish to every platform with one click',
  'Customize the text for each platform',
  'Track every post in one timeline',
];

const LOGOS = ['linkedin', 'instagram', 'facebook', 'threads'];

export default function LoginPage() {
  const router = useRouter();
  const { login, isAuthenticated } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [capsOn, setCapsOn] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [verifyEmail, setVerifyEmail] = useState<string | null>(null);
  const submittingRef = useRef(false);
  const fallbackTimer = useRef<number | undefined>(undefined);

  // Context ko pata chalte hi ki user logged in hai, tabhi redirect karo
  useEffect(() => {
    if (isAuthenticated) router.replace('/dashboard');
  }, [isAuthenticated, router]);

  useEffect(() => () => window.clearTimeout(fallbackTimer.current), []);

  const goToDashboard = () => {
    router.replace('/dashboard');
    // Safety net: agar 2.5s mein navigate nahi hua to full reload se session pakdo
    fallbackTimer.current = window.setTimeout(() => {
      if (window.location.pathname !== '/dashboard') window.location.assign('/dashboard');
    }, 2500);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submittingRef.current) return;
    submittingRef.current = true;
    setSubmitting(true);
    const toastId = toast.loading('Signing you in...');

    try {
      await login(email.trim(), password);
      toast.success('Welcome back!', { id: toastId });
      goToDashboard();
    } catch (err) {
      if (isEmailNotConfirmed(err)) {
        toast.error('Please verify your email to continue.', { id: toastId });
        setVerifyEmail(email.trim().toLowerCase());
      } else {
        toast.error(authErrorMessage(err, 'Login failed'), { id: toastId });
      }
      submittingRef.current = false;
      setSubmitting(false);
    }
  };

  // OTP verify ho gaya: ab usi password se login karo
  const finishSignIn = async () => {
    await login(verifyEmail ?? email.trim().toLowerCase(), password);
    goToDashboard();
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
              Your social workflow, connected
            </motion.span>

            <motion.h1
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1, duration: 0.7 }}
              className="mt-7 text-5xl font-bold leading-[1.05] tracking-tighter"
            >
              One idea.
              <br />
              <span className="text-brand">Every platform.</span>
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2, duration: 0.7 }}
              className="mt-5 max-w-md text-lg leading-relaxed text-white/70"
            >
              Write one post and publish it to all your social accounts, or just the ones you choose.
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
                {verifyEmail ? (
                  <motion.div
                    key="otp"
                    initial={{ opacity: 0, x: 24 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -24 }}
                    transition={{ duration: 0.25 }}
                  >
                    <OtpVerify
                      email={verifyEmail}
                      alreadySent={false}
                      backLabel="Back to sign in"
                      onVerified={finishSignIn}
                      onBack={() => setVerifyEmail(null)}
                    />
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
                      <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-navy/50">Sign in</p>
                      <h2 className="mt-2 text-2xl font-semibold">Welcome Back</h2>
                      <p className="mt-1 text-sm text-navy/60">Sign in to manage your accounts and publish posts</p>
                    </div>

                    <form onSubmit={handleSubmit} className="space-y-5">
                      <div>
                        <label htmlFor="email" className={labelCls}>Email</label>
                        <div className={fieldWrap}>
                          <Mail size={16} className={iconCls} />
                          <input
                            id="email"
                            name="email"
                            type="email"
                            autoComplete="email"
                            autoFocus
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
                            autoComplete="current-password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            onKeyUp={(e) => setCapsOn(e.getModifierState('CapsLock'))}
                            onBlur={() => setCapsOn(false)}
                            className={inputCls}
                            placeholder="Enter your password"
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
                        {capsOn && <p className="mt-1.5 text-xs text-amber-600">Caps Lock is on</p>}
                      </div>

                      <Button type="submit" disabled={submitting || !email || !password} className={primaryBtn}>
                        <span className="pointer-events-none absolute inset-y-0 -left-1/3 w-1/3 -skew-x-12 bg-white/20 transition-transform duration-700 group-hover:translate-x-[450%]" />
                        {submitting ? (
                          <span className="relative flex items-center justify-center gap-2">
                            <Loader2 size={16} className="animate-spin" /> Signing in...
                          </span>
                        ) : (
                          <span className="relative flex items-center justify-center gap-2">
                            Sign In
                            <ArrowRight size={16} className="transition-transform duration-300 group-hover:translate-x-1" />
                          </span>
                        )}
                      </Button>
                    </form>

                    {/* <p className="mt-6 text-center text-sm text-navy/65">
                      Don&apos;t have an account?{' '}
                      <Link
                        href="/register"
                        className="font-semibold text-navy underline-offset-4 transition-all hover:underline"
                      >
                        Sign Up
                      </Link>
                    </p> */}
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