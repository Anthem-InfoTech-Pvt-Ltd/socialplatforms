'use client';

import { useEffect, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowRight,
  ArrowUpRight,
  Bookmark,
  Check,
  ChevronDown,
  History,
  Home as HomeIcon,
  ImageIcon,
  Layers,
  Menu,
  Play,
  Plus,
  Rocket,
  Send,
  SlidersHorizontal,
  Sparkles,
  Users,
  Workflow,
  X,
} from 'lucide-react';
import { useAuth } from '@/store/AuthContext';
import { cn } from '@/lib/utils';
import { GlowingEffect } from '@/components/ui/glowing-effect';
import { FloatingDock } from '@/components/ui/floating-dock';
import { AnimatedTooltip } from '@/components/ui/animated-tooltip';
import { CanvasRevealEffect } from '@/components/ui/canvas-reveal-effect';
import { BackgroundCubesGrid } from '@/components/ui/background-cubes-grid';
import Image from 'next/image';

/* ---------------- logos (inline for Google products) ---------------- */

const svgUri = (svg: string) => `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;

const GOOGLE_CHAT_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path fill="#00AC47" d="M5 2h14a3 3 0 0 1 3 3v10a3 3 0 0 1-3 3h-6.5L8 22.2V18H5a3 3 0 0 1-3-3V5a3 3 0 0 1 3-3z"/><rect x="6.5" y="7" width="11" height="2.2" rx="1.1" fill="#fff"/><rect x="6.5" y="11" width="7" height="2.2" rx="1.1" fill="#fff"/></svg>`;

const GOOGLE_BUSINESS_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path fill="#4285F4" d="M3.2 3h17.6l1.4 5.6a3.2 3.2 0 0 1-5.6 1.9 3.2 3.2 0 0 1-5.2 0 3.2 3.2 0 0 1-5.2 0A3.2 3.2 0 0 1 1.8 8.6L3.2 3z"/><path fill="#1A73E8" d="M4 12.2h16V21H4z"/><rect x="9.5" y="14.5" width="5" height="6.5" rx=".8" fill="#fff"/></svg>`;

/* ---------------- data ---------------- */

const PLATFORMS = [
  {
    id: 1,
    name: 'LinkedIn',
    handle: 'Acme Studio',
    designation: 'Professional updates',
    image: '/platforms/linkedin.svg',
    blurb: 'Share company news, thought leadership and announcements with your professional network.',
    sample:
      "We're excited to announce our new analytics dashboard, built for teams that need clearer reporting and faster decisions.\n\n#ProductUpdate #SaaS",
  },
  {
    id: 2,
    name: 'Instagram',
    handle: '@acmestudio',
    designation: 'Visual storytelling',
    image: '/platforms/instagram.svg',
    blurb: 'Publish posts with captions and hashtags written for your followers.',
    sample: 'New drop 🚀 Analytics, now simpler than ever. Tap the link in bio to try it.\n\n#launch #newfeature #saas',
  },
  {
    id: 3,
    name: 'Facebook',
    handle: 'Acme Studio',
    designation: 'Pages & communities',
    image: '/platforms/facebook.svg',
    blurb: 'Keep your page active and your community informed with longer, friendlier posts.',
    sample: 'Big news! Our new analytics dashboard is live. Come take a look and tell us what you think in the comments.',
  },
  {
    id: 4,
    name: 'Threads',
    handle: '@acmestudio',
    designation: 'Short conversations',
    image: '/platforms/threads.svg',
    blurb: 'Start conversations with short, punchy posts that fit the way people talk on Threads.',
    sample: 'Analytics just got a lot simpler. The new dashboard is live. What should we add next?',
  },
  {
    id: 5,
    name: 'Google Chat',
    handle: 'Team space',
    designation: 'Team announcements',
    image: svgUri(GOOGLE_CHAT_SVG),
    blurb: 'Notify your team inside Google Chat spaces without leaving your dashboard.',
    sample: 'Team, the new analytics dashboard is now live. Please review it and share your feedback in this space.',
  },
  {
    id: 6,
    name: 'Google Business',
    handle: 'Acme Studio',
    designation: 'Local presence',
    image: svgUri(GOOGLE_BUSINESS_SVG),
    blurb: 'Post updates to your Google Business Profile and stay visible to customers searching nearby.',
    sample: 'Update: our new analytics dashboard is now available. Visit our website to see what is new.',
  },
];

const FEATURES = [
  {
    icon: Send,
    title: 'Publish everywhere at once',
    desc: 'Write one post and send it to every platform you select with a single click. No more copying and pasting between tabs.',
    className: 'md:col-span-2',
  },
  {
    icon: SlidersHorizontal,
    title: 'Customize per platform',
    desc: 'Adjust the text for each platform so every post fits its audience.',
    className: '',
  },
  {
    icon: Users,
    title: 'Multiple accounts',
    desc: 'Connect several social accounts and choose exactly which ones receive each post.',
    className: '',
  },
  {
    icon: History,
    title: 'Complete post history',
    desc: 'See what was posted, where and when, across every connected platform. One timeline replaces six separate dashboards.',
    className: 'md:col-span-2',
  },
  {
    icon: Sparkles,
    title: 'AI post generation',
    desc: 'Generate a first draft with AI, then refine it before you publish.',
    className: '',
  },
  {
    icon: Bookmark,
    title: 'Saved texts',
    desc: 'Keep reusable snippets such as intros, disclaimers and hashtags, and drop them into any post in seconds.',
    className: 'md:col-span-2',
  },
];

const STEPS = [
  { title: 'Connect your accounts', desc: 'Authorize each platform securely and add as many accounts as you manage.' },
  { title: 'Write your post', desc: 'Type your own content or generate a draft with AI, then reuse saved texts.' },
  { title: 'Choose and customize', desc: 'Select the platforms and accounts, and tailor the text for each one if needed.' },
  { title: 'Publish and track', desc: 'Publish with one click, then follow every post in your history.' },
];

const STATS = [
  { value: '6', label: 'Supported platforms', desc: 'LinkedIn, Instagram, Facebook and more' },
  { value: '1 click', label: 'To publish everywhere', desc: 'One post, every selected account' },
  { value: 'Multi', label: 'Accounts per platform', desc: 'Connect as many as you manage' },
  { value: 'Full', label: 'Post history tracking', desc: 'See what went live, where and when' },
];

const HISTORY = [
  { text: 'Product launch announcement', platforms: [0, 1, 2], time: '2 minutes ago' },
  { text: 'Weekly team update', platforms: [4, 0], time: '3 hours ago' },
  { text: 'Opening hours update', platforms: [5, 2], time: 'Yesterday' },
  { text: 'Customer success story', platforms: [0, 2, 3], time: '2 days ago' },
];

const FAQ = [
  {
    q: 'Which platforms can I post to?',
    a: 'LinkedIn, Instagram, Facebook, Threads, Google Chat and Google Business Profile.',
  },
  {
    q: 'Can I connect more than one account?',
    a: 'Yes. You can add multiple accounts and choose which ones receive each post.',
  },
  {
    q: 'Can I write different text for each platform?',
    a: 'Yes. Start with one post, then customize the wording for any platform before publishing.',
  },
  {
    q: 'Where can I see what I have already posted?',
    a: 'Every post is recorded in your history with its platforms and time, so you can review it anytime.',
  },
];

/* ---------------- building blocks ---------------- */

function Logo({ i, size = 18, className }: { i: number; size?: number; className?: string }) {
  const p = PLATFORMS[i];
  return (
    <span
      className={cn('inline-flex shrink-0 items-center justify-center rounded-lg bg-white ring-1 ring-black/5', className)}
      style={{ width: size + 14, height: size + 14 }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={p.image} alt={p.name} width={size} height={size} />
    </span>
  );
}

type Tone = 'white' | 'mist' | 'navy' | 'deep';

function Section({ id, tone, children, className }: { id?: string; tone: Tone; children: ReactNode; className?: string }) {
  const tones: Record<Tone, string> = {
    white: 'bg-white text-navy',
    mist: 'bg-mist text-navy',
    navy: 'bg-navy text-white',
    deep: 'bg-navy-deep text-white',
  };
  return (
    <section id={id} className={cn('relative scroll-mt-14 py-24', tones[tone], className)}>
      <div className="mx-auto max-w-6xl px-4">{children}</div>
    </section>
  );
}

function Eyebrow({ children, dark }: { children: ReactNode; dark?: boolean }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-2 rounded-full border px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.2em]',
        dark ? 'border-brand/40 text-brand' : 'border-navy/20 text-navy'
      )}
    >
      <span className={cn('size-1.5 rounded-full', dark ? 'bg-brand' : 'bg-navy')} />
      {children}
    </span>
  );
}

function SectionHead({ eyebrow, title, desc, dark }: { eyebrow: string; title: string; desc?: string; dark?: boolean }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-80px' }}
      transition={{ duration: 0.6 }}
      className="mx-auto mb-14 max-w-2xl text-center"
    >
      <Eyebrow dark={dark}>{eyebrow}</Eyebrow>
      <h2 className="mt-5 text-3xl font-bold tracking-tight md:text-4xl">{title}</h2>
      {desc && <p className={cn('mt-4', dark ? 'text-white/65' : 'text-navy/65')}>{desc}</p>}
    </motion.div>
  );
}

function CubesGrid() {
  const cols = 28;
  const rows = 18;
  return (
    <div className="absolute inset-0 overflow-hidden [mask-image:radial-gradient(ellipse_at_60%_40%,black_10%,transparent_70%)]">
      <div
        className="grid h-full w-full"
        style={{ gridTemplateColumns: `repeat(${cols}, 1fr)`, gridTemplateRows: `repeat(${rows}, 1fr)` }}
      >
        {Array.from({ length: cols * rows }).map((_, i) => (
          <div
            key={i}
            className="border-[0.5px] border-white/[0.06] transition-colors duration-[1800ms] hover:bg-brand/25 hover:duration-0"
          />
        ))}
      </div>
    </div>
  );
}

/* ---------------- rotating headline ---------------- */

const IMPACT_WORDS = ['More impact.', 'More reach.', 'More growth.', 'More time.', 'More focus.'];

function RotatingWords({ words, interval = 2600, className }: { words: string[]; interval?: number; className?: string }) {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    const t = setInterval(() => setIndex((i) => (i + 1) % words.length), interval);
    return () => clearInterval(t);
  }, [words.length, interval]);

  return (
    <span className={cn('relative block h-[1.2em] overflow-hidden whitespace-nowrap leading-[1.2]', className)} aria-live="polite">
      <AnimatePresence mode="wait" initial={false}>
        <motion.span
          key={words[index]}
          initial={{ y: '100%', opacity: 0, filter: 'blur(6px)' }}
          animate={{ y: 0, opacity: 1, filter: 'blur(0px)' }}
          exit={{ y: '-100%', opacity: 0, filter: 'blur(6px)' }}
          transition={{ duration: 0.5, ease: [0.215, 0.61, 0.355, 1] }}
          className="block"
        >
          {words[index]}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

/* ---------------- hero mock ---------------- */

function WorkspaceMock() {
  const [selected, setSelected] = useState<number[]>(PLATFORMS.map((_, i) => i));
  const [state, setState] = useState<'idle' | 'publishing' | 'done'>('idle');

  const toggle = (i: number) =>
    setSelected((s) => (s.includes(i) ? s.filter((x) => x !== i) : [...s, i]));

  const publish = () => {
    if (!selected.length || state !== 'idle') return;
    setState('publishing');
    setTimeout(() => setState('done'), 1200);
    setTimeout(() => setState('idle'), 3400);
  };

  return (
    <div className="relative mx-auto w-full max-w-md pb-10">
      {/* floating cards */}
      <motion.div
        animate={{ y: [0, -6, 0] }}
        transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
        className="absolute -right-6 top-12 z-20 flex items-center gap-3 rounded-xl bg-[#f4f9fc] px-3 py-2.5 text-navy shadow-xl"
      >
        <span className="flex size-9 items-center justify-center rounded-lg bg-brand/30">
          <Sparkles className="size-4" />
        </span>
        <p className="text-xs leading-tight">
          One post.
          <br />
          <span className="font-semibold">All your platforms.</span>
        </p>
      </motion.div>

      <motion.div
        animate={{ y: [0, 6, 0] }}
        transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut' }}
        className="absolute -left-6 bottom-28 z-20 flex items-center gap-3 rounded-xl bg-[#f4f9fc] px-3 py-2.5 text-navy shadow-xl"
      >
        <span className="flex size-9 items-center justify-center rounded-lg bg-brand/30">
          <Check className="size-4" />
        </span>
        <p className="text-xs leading-tight">
          <span className="font-semibold">Ready to go</span>
          <br />
          <span className="text-navy/60">{selected.length} platforms, one simple flow</span>
        </p>
      </motion.div>

      {/* window */}
      <div className="overflow-hidden rounded-2xl bg-[#f2f7fb] text-navy shadow-2xl shadow-black/40">
        <div className="flex items-center justify-between border-b border-line px-4 py-3">
          <div className="flex gap-1.5">
            <span className="size-2 rounded-full bg-navy/20" />
            <span className="size-2 rounded-full bg-navy/20" />
            <span className="size-2 rounded-full bg-navy/20" />
          </div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-navy/50">SocialPosts workspace</p>
          <span className="w-9" />
        </div>

        <div className="p-6">
          <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-navy/50">Workspace / Compose</p>
          <h3 className="mt-3 text-xl font-medium">Create a post</h3>
          <p className="mt-1 text-xs text-navy/55">Share something with your audience.</p>

          <div className="mt-4 rounded-xl border border-line bg-white p-4">
            <div className="flex items-center gap-3">
              <span className="flex size-9 items-center justify-center rounded-full bg-navy text-sm font-semibold text-white">A</span>
              <div>
                <p className="text-xs font-semibold">Acme Studio</p>
                <p className="flex items-center gap-1 text-[10px] text-navy/50">
                  All selected accounts <ChevronDown className="size-3" />
                </p>
              </div>
            </div>
            <p className="mt-4 text-xs leading-relaxed text-navy/80">
              Good ideas deserve to be shared.
              <br />
              Here&apos;s to showing up, everywhere that matters.
            </p>
            <div className="mt-4 flex items-center justify-between border-t border-line pt-3 text-[11px] text-navy/60">
              <span className="flex items-center gap-1.5">
                <ImageIcon className="size-3.5" /> Add media
              </span>
              <span className="flex items-center gap-1">
                Customize for each platform <ArrowUpRight className="size-3" />
              </span>
            </div>
          </div>

          <div className="mt-5 flex items-center justify-between text-xs">
            <p>
              <span className="font-semibold">Share to</span>{' '}
              <span className="text-[10px] text-navy/50">{selected.length} accounts selected</span>
            </p>
            <span className="flex items-center gap-1 text-[10px] text-navy/55">
              <Plus className="size-3" /> Add account
            </span>
          </div>

          <div className="mt-3 grid grid-cols-2 gap-2">
            {PLATFORMS.map((p, i) => {
              const on = selected.includes(i);
              return (
                <button
                  key={p.id}
                  onClick={() => toggle(i)}
                  className={cn(
                    'flex items-center justify-between rounded-lg border bg-white px-3 py-2.5 text-left transition',
                    on ? 'border-brand' : 'border-line opacity-70 hover:opacity-100'
                  )}
                >
                  <span className="flex items-center gap-2.5">
                    <Logo i={i} size={16} className="bg-mist" />
                    <span>
                      <span className="block text-[11px] font-semibold leading-tight">{p.name}</span>
                      <span className="block text-[10px] text-navy/50">{p.handle}</span>
                    </span>
                  </span>
                  <span
                    className={cn(
                      'flex size-4 items-center justify-center rounded-full',
                      on ? 'bg-navy text-white' : 'border border-line'
                    )}
                  >
                    {on && <Check className="size-2.5" />}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="mt-5 flex items-center justify-between">
            <p className="text-[10px] text-navy/50">
              {state === 'done' ? 'Published successfully' : 'Ready to share'}
            </p>
            <button
              onClick={publish}
              disabled={!selected.length}
              className="flex items-center gap-1.5 rounded-lg bg-navy px-4 py-2 text-xs font-semibold text-white transition hover:bg-navy-soft disabled:opacity-40"
            >
              {state === 'idle' && (
                <>
                  Publish post <ArrowUpRight className="size-3.5" />
                </>
              )}
              {state === 'publishing' && 'Publishing...'}
              {state === 'done' && (
                <>
                  Published <Check className="size-3.5" />
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      <p className="mt-4 flex items-center justify-end gap-2 text-[10px] font-semibold uppercase tracking-[0.2em] text-brand/70">
        <span className="size-1.5 rounded-full bg-brand" /> Illustrative product preview
      </p>
    </div>
  );
}

/* ---------------- sections ---------------- */

function FeatureCard({ icon: Icon, title, desc, className }: (typeof FEATURES)[number]) {
  return (
    <li className={cn('list-none', className)}>
      <div className="relative h-full rounded-2xl border border-line bg-white/60 p-2 md:rounded-3xl md:p-3">
        <GlowingEffect spread={40} glow disabled={false} proximity={64} inactiveZone={0.01} borderWidth={3} />
        <div className="relative flex h-full min-h-[13rem] flex-col justify-between gap-8 rounded-xl border border-line bg-white p-6">
          <span className="flex size-11 items-center justify-center rounded-xl bg-navy text-brand">
            <Icon className="size-5" />
          </span>
          <div>
            <h3 className="text-lg font-semibold">{title}</h3>
            <p className="mt-2 text-sm leading-relaxed text-navy/65">{desc}</p>
          </div>
        </div>
      </div>
    </li>
  );
}

function PlatformCard({ i }: { i: number }) {
  const p = PLATFORMS[i];
  const [hovered, setHovered] = useState(false);
  return (
    <div
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      className="group/canvas-card relative flex h-[17rem] w-full items-center justify-center overflow-hidden rounded-2xl border border-white/10 bg-navy-soft p-6"
    >
      <AnimatePresence>
        {hovered && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="absolute inset-0 h-full w-full">
            <CanvasRevealEffect animationSpeed={3} containerClassName="bg-navy-deep" colors={[[142, 197, 230]]} dotSize={3} />
          </motion.div>
        )}
      </AnimatePresence>
      <div className="relative z-20 text-center">
        <Logo i={i} size={30} className="mx-auto" />
        <h3 className="mt-4 text-xl font-semibold text-white">{p.name}</h3>
        <p className="mt-2 text-sm text-white/60 transition group-hover/canvas-card:text-white">{p.blurb}</p>
      </div>
    </div>
  );
}

function CustomizeDemo() {
  const [active, setActive] = useState(0);
  const p = PLATFORMS[active];
  return (
    <div className="grid items-start gap-10 lg:grid-cols-5">
      <div className="space-y-4 lg:col-span-2">
        <h3 className="text-2xl font-semibold">One idea. A message for every audience.</h3>
        <p className="text-navy/65">
          Start with a single post, then adjust the wording for each platform. Keep it professional on LinkedIn, short on Threads and direct in Google Chat.
        </p>
        <ul className="space-y-2.5 text-sm">
          {['Edit the text for each selected platform', 'Choose exactly which accounts receive the post', 'Preview before you publish'].map((t) => (
            <li key={t} className="flex items-center gap-2.5">
              <span className="flex size-5 items-center justify-center rounded-full bg-navy text-white">
                <Check className="size-3" />
              </span>
              {t}
            </li>
          ))}
        </ul>
      </div>

      <div className="relative rounded-3xl border border-line bg-white/60 p-2 md:p-3 lg:col-span-3">
        <GlowingEffect spread={40} glow disabled={false} proximity={64} inactiveZone={0.01} borderWidth={3} />
        <div className="relative rounded-2xl border border-line bg-white p-5">
          <div className="flex flex-wrap gap-2">
            {PLATFORMS.map((pl, i) => (
              <button
                key={pl.id}
                onClick={() => setActive(i)}
                className={cn(
                  'flex items-center gap-2 rounded-lg border px-3 py-1.5 text-sm transition',
                  active === i ? 'border-navy bg-navy text-white' : 'border-line text-navy/70 hover:bg-mist'
                )}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={pl.image} alt="" width={14} height={14} className="rounded-sm bg-white p-px" />
                {pl.name}
              </button>
            ))}
          </div>
          <AnimatePresence mode="wait">
            <motion.div
              key={p.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2 }}
              className="mt-4 min-h-[9rem] whitespace-pre-line rounded-xl border border-line bg-mist p-4 text-sm leading-relaxed"
            >
              {p.sample}
            </motion.div>
          </AnimatePresence>
          <p className="mt-3 text-xs text-navy/50">Sample text, customized for {p.name}.</p>
        </div>
      </div>
    </div>
  );
}

/* ---------------- navbar ---------------- */

const NAV_LINKS = [
  { label: 'Features', href: '#features' },
  { label: 'Platforms', href: '#platforms' },
  { label: 'How it works', href: '#how' },
  { label: 'History', href: '#history' },
  { label: 'FAQ', href: '#faq' },
];

function Navbar() {
  const { isAuthenticated } = useAuth();
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState('');
  const [hovered, setHovered] = useState<string | null>(null);

  const primaryHref = isAuthenticated ? '/dashboard' : '/register';
  const primaryLabel = isAuthenticated ? 'Open dashboard' : 'Get started';

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const ids = ['home', ...NAV_LINKS.map((l) => l.href.slice(1)), 'customize'];
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) setActive(e.target.id === 'home' ? '' : e.target.id);
        });
      },
      { rootMargin: '-45% 0px -50% 0px' }
    );
    ids.forEach((id) => {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    });
    return () => observer.disconnect();
  }, []);

  const solid = scrolled || open;

  return (
    <header
      className={cn(
        'fixed inset-x-0 top-0 z-50 border-b transition-all duration-300',
        solid
          ? 'border-white/10 bg-navy-deep/80 shadow-lg shadow-black/20 backdrop-blur-xl'
          : 'border-transparent bg-transparent'
      )}
    >
      <div
        className={cn(
          'mx-auto flex max-w-7xl items-center justify-between px-5 transition-all duration-300 sm:px-8',
          scrolled ? 'h-14' : 'h-20'
        )}
      >
        {/* logo */}
        <Link href="/" className="flex items-center gap-2.5">
          <Image
            src="/image/logo.png"
            alt="SocialPosts logo"
            width={120}
            height={32}
            priority
            style={{ width: 'auto', height: '36px' }}
          />
          <span className="text-xl font-semibold tracking-tight">
            Social<span className="text-brand">Posts</span>
          </span>
        </Link>

        {/* links */}
        <nav className="hidden items-center gap-1 md:flex" onMouseLeave={() => setHovered(null)}>
          {NAV_LINKS.map((l) => {
            const id = l.href.slice(1);
            const isActive = active === id;
            return (
              <a
                key={id}
                href={l.href}
                onMouseEnter={() => setHovered(id)}
                className={cn(
                  'relative rounded-full px-4 py-2 text-sm font-medium transition-colors',
                  isActive ? 'text-white' : 'text-white/65 hover:text-white'
                )}
              >
                {hovered === id && (
                  <motion.span
                    layoutId="nav-hover"
                    className="absolute inset-0 rounded-full bg-white/10"
                    transition={{ type: 'spring', bounce: 0.2, duration: 0.4 }}
                  />
                )}
                <span className="relative">{l.label}</span>
                {isActive && (
                  <motion.span
                    layoutId="nav-active"
                    className="absolute inset-x-4 -bottom-0.5 h-0.5 rounded-full bg-brand"
                    transition={{ type: 'spring', bounce: 0.2, duration: 0.5 }}
                  />
                )}
              </a>
            );
          })}
        </nav>

        {/* actions */}
        <div className="flex items-center gap-2">
          {!isAuthenticated && (
            <Link
              href="/login"
              className="hidden rounded-lg px-4 py-2 text-sm font-medium text-white/75 transition hover:text-white sm:block"
            >
              Sign in
            </Link>
          )}
          <Link
            href={primaryHref}
            className="group hidden items-center gap-2 rounded-lg bg-[#eaf3f9] px-4 py-2 text-sm font-semibold text-navy transition hover:bg-white sm:inline-flex"
          >
            {primaryLabel}
            <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
          </Link>
          <button
            onClick={() => setOpen((o) => !o)}
            aria-label="Toggle menu"
            className="flex size-10 items-center justify-center rounded-lg border border-white/15 text-white md:hidden"
          >
            {open ? <X className="size-5" /> : <Menu className="size-5" />}
          </button>
        </div>
      </div>

      {/* mobile menu */}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="overflow-hidden border-t border-white/10 md:hidden"
          >
            <div className="flex flex-col gap-1 px-5 py-4">
              {NAV_LINKS.map((l) => (
                <a
                  key={l.href}
                  href={l.href}
                  onClick={() => setOpen(false)}
                  className={cn(
                    'rounded-lg px-3 py-3 text-sm font-medium',
                    active === l.href.slice(1) ? 'bg-white/10 text-white' : 'text-white/70 hover:bg-white/5'
                  )}
                >
                  {l.label}
                </a>
              ))}
              <div className="mt-3 flex gap-2">
                {!isAuthenticated && (
                  <Link
                    href="/login"
                    onClick={() => setOpen(false)}
                    className="flex-1 rounded-lg border border-white/20 py-3 text-center text-sm font-semibold"
                  >
                    Sign in
                  </Link>
                )}
                <Link
                  href={primaryHref}
                  onClick={() => setOpen(false)}
                  className="flex-1 rounded-lg bg-[#eaf3f9] py-3 text-center text-sm font-semibold text-navy"
                >
                  {primaryLabel}
                </Link>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}

/* ---------------- page ---------------- */

export default function Home() {
  const { isAuthenticated } = useAuth();
  const primaryHref = isAuthenticated ? '/dashboard' : '/register';
  const primaryLabel = isAuthenticated ? 'Open dashboard' : 'Get started free';

  // theme-independent: no `dark:` variants
  const dockIcon = 'h-full w-full text-neutral-500';
  const dockItems = [
    { title: 'Home', icon: <HomeIcon className={dockIcon} />, href: '#home' },
    { title: 'Features', icon: <Layers className={dockIcon} />, href: '#features' },
    { title: 'Platforms', icon: <Sparkles className={dockIcon} />, href: '#platforms' },
    { title: 'How it works', icon: <Workflow className={dockIcon} />, href: '#how' },
    { title: 'History', icon: <History className={dockIcon} />, href: '#history' },
    { title: 'Get started', icon: <Rocket className={dockIcon} />, href: primaryHref },
  ];

  return (
    <main className="min-h-screen overflow-x-hidden bg-navy text-white">
      {/* navbar */}
      <Navbar />

      {/* hero */}
      <section id="home" className="relative flex min-h-screen flex-col overflow-hidden bg-navy pt-20">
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
        <div className="pointer-events-none absolute -right-8 top-44 size-[24rem] rounded-full border border-white/[0.06]" />

        <div className="pointer-events-none relative z-10 mx-auto grid w-full max-w-6xl flex-1 items-center gap-12 px-4 py-16 lg:grid-cols-[1.05fr_1fr]">
          <div>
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
              className="mt-8 text-5xl font-bold leading-[1.02] tracking-tighter md:text-7xl"
            >
              One idea.
              <br />
              Every platform.
              <RotatingWords words={IMPACT_WORDS} className="text-brand" />
            </motion.h1>

            <motion.div
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2, duration: 0.7 }}
              className="mt-8 max-w-lg"
            >
              <p className="font-semibold">Create once. Share everywhere.</p>
              <p className="mt-4 text-lg leading-relaxed text-white/70">
                Meet the simpler way to manage social. Create, customize and share posts across your favorite platforms, all from one place.
              </p>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3, duration: 0.7 }}
              className="pointer-events-auto mt-9 flex flex-wrap items-center gap-6"
            >
              <Link
                href={primaryHref}
                className="inline-flex items-center gap-3 rounded-lg bg-[#eaf3f9] px-6 py-4 text-sm font-semibold text-navy transition hover:bg-white"
              >
                {isAuthenticated ? 'Open dashboard' : 'Explore SocialPosts'} <ArrowRight className="size-4" />
              </Link>
              <a href="#how" className="flex items-center gap-3 text-sm font-semibold">
                <span className="flex size-9 items-center justify-center rounded-full border border-white/30">
                  <Play className="size-3.5 fill-white" />
                </span>
                See how it works
              </a>
            </motion.div>

            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.5 }}
              className="mt-8 flex items-center gap-2 text-sm text-white/60"
            >
              <Check className="size-4 text-brand" /> One workspace. Every conversation.
            </motion.p>
          </div>

          <motion.div
            initial={{ opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4, duration: 0.8 }}
            className="pointer-events-auto"
          >
            <WorkspaceMock />
          </motion.div>
        </div>

        <div className="relative z-10 mx-auto w-full max-w-6xl px-4">
          <div className="flex items-center justify-between border-t border-white/10 py-6 text-[11px] font-semibold uppercase tracking-[0.2em] text-brand/80">
            <span>Built for the way you share</span>
            <a href="#features" className="flex items-center gap-2 hover:text-brand">
              Scroll to explore <ChevronDown className="size-3.5" />
            </a>
          </div>
        </div>
      </section>

      {/* stats */}
      <section className="relative z-20 bg-[linear-gradient(to_bottom,var(--color-navy)_50%,var(--color-mist)_50%)] px-4">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-40px' }}
          transition={{ duration: 0.6 }}
          className="mx-auto grid max-w-6xl grid-cols-2 overflow-hidden rounded-3xl border border-line bg-white text-navy shadow-xl shadow-navy/15 md:grid-cols-4"
        >
          {STATS.map((s, i) => (
            <div
              key={s.label}
              className={cn(
                'border-line px-7 py-8',
                i % 2 === 1 && 'border-l',
                i >= 2 && 'border-t md:border-t-0',
                i > 0 && 'md:border-l'
              )}
            >
              <p className="text-2xl font-bold tracking-tight text-[#2f5f86] md:text-4xl">{s.value}</p>
              <p className="mt-3 text-sm font-semibold">{s.label}</p>
              <p className="mt-1 text-xs text-navy/55">{s.desc}</p>
            </div>
          ))}
        </motion.div>
      </section>

      {/* features */}
      <Section id="features" tone="mist">
        <SectionHead
          eyebrow="Features"
          title="Everything you need to run social media in one dashboard"
          desc="From writing to publishing to tracking, SocialPosts keeps your whole posting workflow in one place."
        />
        <ul className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {FEATURES.map((f) => (
            <FeatureCard key={f.title} {...f} />
          ))}
        </ul>
      </Section>

      {/* platforms */}
      <Section id="platforms" tone="deep">
        <SectionHead
          dark
          eyebrow="Platforms"
          title="Six platforms. One workflow."
          desc="Connect your accounts and reach every audience from the same composer. Hover a card to explore."
        />
        <div className="mb-10 flex flex-col items-center gap-3">
          <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-white/50">Publish to</p>
          <div className="flex">
            <AnimatedTooltip items={PLATFORMS} />
          </div>
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {PLATFORMS.map((_, i) => (
            <PlatformCard key={i} i={i} />
          ))}
        </div>
        <p className="mt-8 text-center text-sm text-white/55">
          Add multiple accounts for every platform and pick the right ones for each post.
        </p>
      </Section>

      {/* customize */}
      <Section id="customize" tone="white">
        <SectionHead eyebrow="Customization" title="Tailor every post to the platform it lands on" />
        <CustomizeDemo />
      </Section>

      {/* how it works */}
      <Section id="how" tone="navy">
        <SectionHead dark eyebrow="How it works" title="From first connection to published post in four steps" />
        <ol className="relative grid gap-6 md:grid-cols-4">
          <div className="absolute left-6 right-6 top-6 hidden h-px bg-white/15 md:block" />
          {STEPS.map((s, i) => (
            <motion.li
              key={s.title}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.12, duration: 0.5 }}
              className="relative"
            >
              <span className="relative z-10 flex size-12 items-center justify-center rounded-full border border-brand/50 bg-navy text-lg font-semibold text-brand">
                {i + 1}
              </span>
              <h3 className="mt-5 text-lg font-semibold">{s.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-white/60">{s.desc}</p>
            </motion.li>
          ))}
        </ol>
      </Section>

      {/* history */}
      <Section id="history" tone="mist">
        <div className="grid items-center gap-12 lg:grid-cols-2">
          <div>
            <Eyebrow>Post history</Eyebrow>
            <h2 className="mt-5 text-3xl font-bold tracking-tight md:text-4xl">Know exactly what went live, and where</h2>
            <p className="mt-4 text-navy/65">
              Every post you publish is recorded with its platforms and time, so you never have to check each network separately.
            </p>
            <ul className="mt-6 space-y-3 text-sm">
              {['One timeline across all platforms', 'See which accounts received each post', 'Review past content before posting something new'].map((t) => (
                <li key={t} className="flex items-center gap-2.5">
                  <span className="flex size-5 items-center justify-center rounded-full bg-navy text-white">
                    <Check className="size-3" />
                  </span>
                  {t}
                </li>
              ))}
            </ul>
          </div>

          <div className="relative rounded-3xl border border-line bg-white/60 p-2 md:p-3">
            <GlowingEffect spread={40} glow disabled={false} proximity={64} inactiveZone={0.01} borderWidth={3} />
            <ul className="relative divide-y divide-line rounded-2xl border border-line bg-white">
              {HISTORY.map((h, idx) => (
                <motion.li
                  key={h.text}
                  initial={{ opacity: 0, x: 20 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: idx * 0.1 }}
                  className="flex items-center justify-between gap-4 p-4"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{h.text}</p>
                    <p className="mt-0.5 text-xs text-navy/50">{h.time}</p>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="flex -space-x-2">
                      {h.platforms.map((pi) => (
                        <Logo key={pi} i={pi} size={14} className="border border-line ring-2 ring-white" />
                      ))}
                    </div>
                    <span className="hidden rounded-full bg-navy px-2.5 py-0.5 text-xs font-medium text-white sm:inline">Published</span>
                  </div>
                </motion.li>
              ))}
            </ul>
            <p className="px-2 pb-1 pt-3 text-xs text-navy/50">Illustrative sample data.</p>
          </div>
        </div>
      </Section>

      {/* faq */}
      <Section id="faq" tone="white">
        <SectionHead eyebrow="FAQ" title="Common questions" />
        <div className="mx-auto max-w-2xl divide-y divide-line rounded-2xl border border-line">
          {FAQ.map((f) => (
            <details key={f.q} className="group p-5">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-medium">
                {f.q}
                <ChevronDown className="size-4 shrink-0 text-navy/50 transition group-open:rotate-180" />
              </summary>
              <p className="mt-3 text-sm leading-relaxed text-navy/65">{f.a}</p>
            </details>
          ))}
        </div>
      </Section>

      {/* CTA + footer */}
      <section className="relative overflow-hidden bg-navy-deep pb-40 pt-24">
        <div className="pointer-events-none absolute left-1/2 top-1/2 size-[40rem] -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/[0.06]" />
        <div className="pointer-events-none absolute left-1/2 top-1/2 size-[28rem] -translate-x-1/2 -translate-y-1/2 rounded-full border border-white/[0.06]" />
        <div className="relative mx-auto max-w-3xl px-4 text-center">
          <h2 className="text-3xl font-bold tracking-tight md:text-5xl">
            Ready to simplify your <span className="text-brand">social media</span>?
          </h2>
          <p className="mt-4 text-white/65">Connect your accounts, write once and publish everywhere with SocialPosts.</p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Link
              href={primaryHref}
              className="inline-flex items-center gap-2 rounded-lg bg-[#eaf3f9] px-7 py-3.5 text-sm font-semibold text-navy hover:bg-white"
            >
              {primaryLabel} <ArrowRight className="size-4" />
            </Link>
            {!isAuthenticated && (
              <Link href="/login" className="rounded-lg border border-white/25 px-7 py-3.5 text-sm font-semibold hover:bg-white/5">
                Sign in
              </Link>
            )}
          </div>
          <p className="mt-20 text-xs text-white/45">
            © {new Date().getFullYear()} SocialPosts ·{' '}
            <Link href="/privacy" className="underline hover:text-white">
              Privacy Policy
            </Link>
          </p>
        </div>
      </section>

      {/* floating dock */}
      <div className="fixed bottom-6 left-1/2 z-50 -translate-x-1/2">
        <FloatingDock items={dockItems} />
      </div>
    </main>
  );
}