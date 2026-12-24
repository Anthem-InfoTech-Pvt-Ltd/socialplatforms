'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/store/AuthContext';
import { useAccounts } from '@/store/AccountsContext';
import { usePosts } from '@/store/PostsContext';
import { Button } from '@/components/ui/button';
import { RichTextEditor } from '@/components/features/RichTextEditor';
import { uploadPostImage } from '@/lib/supabase/storage';
import { LinkedinIcon, InstagramIcon, FacebookIcon } from '@/components/features/SocialIcons';
import { GoogleBusinessIcon } from '@/components/features/GoogleBusinessIcon';
import { DevtoIcon } from '@/components/features/DevtoIcon';
import { MastodonIcon } from '@/components/features/MastodonIcon';
import { splitDevtoTitleAndBody, extractDevtoTags } from '@/lib/social/devto';
import {
  PlatformOverrideEditor,
  type PlatformOverrideValue,
} from '@/components/features/PlatformOverrideEditor';
import {
  CheckCircle2,
  AlertCircle,
  AlertTriangle,
  Send,
  Users2,
  Sparkles,
  Loader2,
  AtSign,
  MessageCircleMore,
  Eye,
  ChevronDown,
  Pencil,
  Undo2,
  Heart,
  MessageCircle,
  Repeat2,
  Bookmark,
  ThumbsUp,
  Globe2,
  MoreHorizontal,
  ArrowUpRight,
  Bot,
  Check,
  Clock,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  X,
} from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import { BlueskyIcon } from '@/components/features/BlueskyIcon';
import { HashnodeIcon } from '@/components/features/HashnodeIcon';
import { extractHashnodeTags, splitHashnodeTitleAndBody } from '@/lib/social/hashnode';
import type { ComponentType } from 'react';
import { consumeEmployeePost } from '@/lib/employee-post/handoff';
import { ScheduledAutoPosts } from '@/components/employee-post/ScheduledAutoPosts';

type PlatformIcon = ComponentType<{ className?: string }>;

const platformLimits: Record<string, number> = {
  facebook: 1000,
  instagram: 1000,
  linkedin: 1000,
  threads: 500,
  bluesky: 300,
  mastodon: 500,
  devto: 5000,
  hashnode: 5000,
  google_business: 1500,
  google_chat: 4096,
}

const platformMeta: Record<string, { label: string; icon: PlatformIcon; bg: string; ring: string }> = {
  facebook: { label: 'Facebook', icon: FacebookIcon, bg: '#1877F2', ring: 'rgba(24,119,242,0.35)' },
  instagram: {
    label: 'Instagram',
    icon: InstagramIcon,
    bg: 'radial-gradient(circle at 30% 107%, #fdf497 0%, #fdf497 5%, #fd5949 45%, #d6249f 60%, #285aeb 90%)',
    ring: 'rgba(214,36,159,0.35)',
  },
  linkedin: { label: 'LinkedIn', icon: LinkedinIcon, bg: '#0A66C2', ring: 'rgba(10,102,194,0.35)' },
  threads: { label: 'Threads', icon: AtSign, bg: '#2b2b2b', ring: 'rgba(0,0,0,0.3)' },
  bluesky: { label: 'Bluesky', icon: BlueskyIcon, bg: '#2b2b2b', ring: 'rgba(0,0,0,0.3)' },
  mastodon: { label: 'Mastodon', icon: MastodonIcon, bg: '#6364FF', ring: 'rgba(99,100,255,0.35)' },
  devto: { label: 'Dev.to', icon: DevtoIcon, bg: '#0A0A0A', ring: 'rgba(10,10,10,0.3)' },
  hashnode: { label: 'Hashnode', icon: HashnodeIcon, bg: '#2962FF', ring: 'rgba(41,98,255,0.35)' },
  google_business: { label: 'Google Business', icon: GoogleBusinessIcon, bg: '#1E293B', ring: 'rgba(0,0,0,0.3)' },
  google_chat: { label: 'Google Chat', icon: MessageCircleMore, bg: '#00897B', ring: 'rgba(0,137,123,0.35)' },
}

const IMAGE_REQUIRED_PLATFORMS = new Set(['instagram']);

const ALL_PLATFORMS = [
  'linkedin',
  'instagram',
  'facebook',
  'threads',
  'bluesky',
  'mastodon',
  'devto',
  'hashnode',
  'google_business',
  'google_chat',
] as const;

// Max chars the editor itself allows. Platforms with a lower limit are
// flagged under the editor instead of blocking typing.
const EDITOR_HARD_LIMIT = 5000;

// localStorage key for "last used platforms/accounts" (per user).
const lastUsedKey = (userId: string) => `compose:last-used:${userId}`;

// ===== [NEW] Draft + schedule helpers =====
const escapeHtml = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

// Posts store plain text, so rebuild simple paragraphs for the editor.
const textToHtml = (t: string) =>
  t
    .split(/\n{2,}/)
    .map((p) => `<p>${escapeHtml(p).replace(/\n/g, '<br>')}</p>`)
    .join('');

// "YYYY-MM-DDTHH:mm" in local time — the format <input type="datetime-local"> expects.
const toLocalInput = (d: Date) => {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};


type SchedulePickerProps = {
  value: string;
  onChange: (value: string) => void;
};

function ProfessionalSchedulePicker({
  value,
  onChange,
}: SchedulePickerProps) {
  const [open, setOpen] = useState(false);

  const initialDate = value ? new Date(value) : new Date();
  const [selectedDate, setSelectedDate] = useState(
    new Date(initialDate.getFullYear(), initialDate.getMonth(), initialDate.getDate())
  );

  const [viewDate, setViewDate] = useState(
    new Date(initialDate.getFullYear(), initialDate.getMonth(), 1)
  );

  // Stored as 24-hour "HH:mm"; shown to the user as AM/PM
  const [selectedTime, setSelectedTime] = useState(
    value
      ? `${String(initialDate.getHours()).padStart(2, "0")}:${String(initialDate.getMinutes()).padStart(2, "0")}`
      : "10:00"
  );

  const [hour24, minute] = selectedTime.split(":").map(Number);
  const period = hour24 >= 12 ? "PM" : "AM";
  const hour12 = hour24 % 12 || 12;

  const updateTime = (h12: number, m: number, p: string) => {
    const h = (h12 % 12) + (p === "PM" ? 12 : 0);
    setSelectedTime(`${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`);
  };

  const timeLabel = `${String(hour12).padStart(2, "0")}:${String(minute).padStart(2, "0")} ${period}`;

  const selectClass =
    "min-w-0 flex-1 cursor-pointer rounded-md border border-border bg-background px-2 py-1.5 text-sm text-foreground outline-none focus:border-primary";

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

  const firstDay = new Date(
    viewDate.getFullYear(),
    viewDate.getMonth(),
    1
  ).getDay();

  const daysInMonth = new Date(
    viewDate.getFullYear(),
    viewDate.getMonth() + 1,
    0
  ).getDate();

  const isSameDay = (a: Date, b: Date) =>
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate();

  const isPastDate = (date: Date) => date < today;

  const isPastDateTime = (date: Date, time: string) => {
    const [hours, minutes] = time.split(":").map(Number);
    const selected = new Date(date);
    selected.setHours(hours, minutes, 0, 0);
    return selected.getTime() <= Date.now();
  };

  const selectQuickDate = (offset: number) => {
    const date = new Date();
    date.setDate(date.getDate() + offset);

    setSelectedDate(date);
    setViewDate(new Date(date.getFullYear(), date.getMonth(), 1));
  };

  const handleApply = () => {
    if (isPastDateTime(selectedDate, selectedTime)) return;

    const [hours, minutes] = selectedTime.split(":").map(Number);

    const finalDate = new Date(selectedDate);
    finalDate.setHours(hours, minutes, 0, 0);

    const formatted =
      `${finalDate.getFullYear()}-${String(finalDate.getMonth() + 1).padStart(2, "0")}-${String(finalDate.getDate()).padStart(2, "0")}T${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;

    onChange(formatted);
    setOpen(false);
  };

  const displayDate = value
    ? new Date(value).toLocaleString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    })
    : "Select date and time";

  const selectedDateInvalid = isPastDateTime(selectedDate, selectedTime);

  return (
    <div className="relative w-full sm:w-auto">

      {/* Trigger */}
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="flex w-full items-center justify-between gap-3 rounded-lg border border-border bg-background px-3 py-2.5 text-sm transition hover:border-primary sm:min-w-[260px]"
      >
        <span className="flex items-center gap-2 text-foreground">
          <CalendarDays className="h-4 w-4 text-primary" />
          {displayDate}
        </span>
        <ChevronRight className="h-4 w-4 text-muted-foreground" />
      </button>

      {/* Calendar Popup */}
      {open && (
        <div className="absolute left-0 top-full z-50 mt-2 w-[min(100vw-2rem,560px)] overflow-hidden rounded-xl border border-border bg-background shadow-2xl sm:w-[560px]">

          <div className="grid grid-cols-1 sm:grid-cols-[1.35fr_0.9fr]">

            {/* Calendar Section */}
            <div className="p-4">

              <div className="mb-5 flex items-center justify-between">
                <div>
                  <h3 className="text-base font-semibold text-foreground">
                    Schedule post
                  </h3>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Select your publishing date
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="rounded-md p-1.5 text-muted-foreground hover:bg-muted"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* Month Navigation */}
              <div className="mb-4 flex items-center justify-between">
                <h4 className="text-sm font-semibold text-foreground">
                  {viewDate.toLocaleDateString("en-US", {
                    month: "long",
                    year: "numeric",
                  })}
                </h4>

                <div className="flex gap-1">
                  <button
                    type="button"
                    onClick={() =>
                      setViewDate(
                        new Date(viewDate.getFullYear(), viewDate.getMonth() - 1, 1)
                      )
                    }
                    className="rounded-md border border-border p-1.5 hover:bg-muted"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      setViewDate(
                        new Date(viewDate.getFullYear(), viewDate.getMonth() + 1, 1)
                      )
                    }
                    className="rounded-md border border-border p-1.5 hover:bg-muted"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {/* Week Days */}
              <div className="grid grid-cols-7 mb-2">
                {days.map((day) => (
                  <div
                    key={day}
                    className="py-2 text-center text-xs font-medium text-muted-foreground"
                  >
                    {day}
                  </div>
                ))}
              </div>

              {/* Dates */}
              <div className="grid grid-cols-7 gap-y-1">
                {Array.from({ length: firstDay }).map((_, i) => (
                  <div key={`empty-${i}`} />
                ))}

                {Array.from({ length: daysInMonth }, (_, i) => {
                  const date = new Date(
                    viewDate.getFullYear(),
                    viewDate.getMonth(),
                    i + 1
                  );

                  const selected = isSameDay(date, selectedDate);
                  const disabled = isPastDate(date);
                  const isToday = isSameDay(date, today);

                  return (
                    <button
                      type="button"
                      key={i}
                      disabled={disabled}
                      onClick={() => setSelectedDate(date)}
                      className={`
                        mx-auto flex h-9 w-9 items-center justify-center
                        rounded-lg text-sm transition
                        ${selected
                          ? "bg-primary text-primary-foreground font-semibold shadow-sm"
                          : isToday
                            ? "border border-primary text-primary"
                            : "text-foreground hover:bg-muted"
                        }
                        ${disabled ? "cursor-not-allowed opacity-30" : ""}
                      `}
                    >
                      {i + 1}
                    </button>
                  );
                })}
              </div>

              {/* Quick Dates */}
              <div className="mt-5 flex gap-2 border-t border-border pt-4">
                <button
                  type="button"
                  onClick={() => selectQuickDate(0)}
                  className="rounded-md border border-border px-3 py-1.5 text-xs hover:border-primary hover:text-primary"
                >
                  Today
                </button>

                <button
                  type="button"
                  onClick={() => selectQuickDate(1)}
                  className="rounded-md border border-border px-3 py-1.5 text-xs hover:border-primary hover:text-primary"
                >
                  Tomorrow
                </button>
              </div>
            </div>

            {/* Time Section */}
            <div className="border-t border-border bg-muted/20 p-4 sm:border-l sm:border-t-0">

              <h4 className="mb-1 text-sm font-semibold text-foreground">
                Select time
              </h4>

              <p className="mb-5 text-xs text-muted-foreground">
                Choose your publishing time
              </p>

              <div className="mb-4 flex items-center gap-1.5">
                <select
                  aria-label="Hour"
                  value={hour12}
                  onChange={(e) => updateTime(Number(e.target.value), minute, period)}
                  className={selectClass}
                >
                  {Array.from({ length: 12 }, (_, i) => i + 1).map((h) => (
                    <option key={h} value={h}>{String(h).padStart(2, "0")}</option>
                  ))}
                </select>

                <span className="text-sm text-muted-foreground">:</span>

                <select
                  aria-label="Minute"
                  value={minute}
                  onChange={(e) => updateTime(hour12, Number(e.target.value), period)}
                  className={selectClass}
                >
                  {Array.from({ length: 60 }, (_, m) => (
                    <option key={m} value={m}>{String(m).padStart(2, "0")}</option>
                  ))}
                </select>

                <select
                  aria-label="AM or PM"
                  value={period}
                  onChange={(e) => updateTime(hour12, minute, e.target.value)}
                  className={selectClass}
                >
                  <option value="AM">AM</option>
                  <option value="PM">PM</option>
                </select>
              </div>

              <div className="rounded-lg border border-border bg-background p-3">
                <p className="mb-2 text-xs text-muted-foreground">
                  Selected schedule
                </p>

                <p className="text-sm font-semibold text-foreground">
                  {selectedDate.toLocaleDateString("en-IN", {
                    weekday: "short",
                    day: "numeric",
                    month: "short",
                    year: "numeric",
                  })}
                </p>

                <p className="mt-1 text-sm text-primary">
                  {timeLabel}
                </p>
              </div>

              {selectedDateInvalid && (
                <p className="mt-3 text-xs text-destructive">
                  Please select a future date and time.
                </p>
              )}

              <button
                type="button"
                onClick={handleApply}
                disabled={selectedDateInvalid}
                className="mt-5 flex w-full items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-primary-foreground transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Check className="h-4 w-4" />
                Apply Schedule
              </button>

            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function ComposePage() {
  const router = useRouter();
  const { user, isAuthenticated, isLoading: authLoading } = useAuth();
  const { accounts, loadAccounts, isLoading: accountsLoading } = useAccounts();
  // [CHANGED] also need posts / loadPosts / deletePost for draft editing
  const { posts, loadPosts, createPost, publishPost, deletePost, isLoading: postsLoading } = usePosts();
  const [contentHtml, setContentHtml] = useState('');
  const [contentText, setContentText] = useState('');
  const [selectedPlatforms, setSelectedPlatforms] = useState<string[]>([]);
  const [selectedAccounts, setSelectedAccounts] = useState<string[]>([]);
  const [isPublishing, setIsPublishing] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [mediaUrls, setMediaUrls] = useState<string[]>([]);
  const [isUploading, setIsUploading] = useState(false);

  const [location, setLocation] = useState<string | null>(null);
  const [showNotes, setShowNotes] = useState(false);
  const [internalNotes, setInternalNotes] = useState('');

  const [showImageRequirement, setShowImageRequirement] = useState(false);

  const [previewPlatform, setPreviewPlatform] = useState<string>('linkedin');

  // ===== Per-platform overrides =====
  const [platformOverrides, setPlatformOverrides] = useState<Record<string, PlatformOverrideValue>>({});
  const [overrideModalPlatform, setOverrideModalPlatform] = useState<string | null>(null);

  // ===== Floating accounts/customize panel =====
  const [openPanel, setOpenPanel] = useState<string | null>(null);
  const publishToRef = useRef<HTMLDivElement>(null);

  // ===== Last-used platform/account restore =====
  const [prefsRestored, setPrefsRestored] = useState(false);
  const [accountsRestored, setAccountsRestored] = useState(false);
  const pendingAccountIdsRef = useRef<string[] | null>(null);

  // ===== [NEW] Draft editing =====
  const [draftId, setDraftId] = useState<string | null>(null);
  // Bumped to remount the editor when we need it to pick up new/cleared content.
  const [editorKey, setEditorKey] = useState(0);
  const draftLoadedRef = useRef(false);

  // ===== [NEW] Scheduling =====
  const [scheduleEnabled, setScheduleEnabled] = useState(false);
  const [scheduledAt, setScheduledAt] = useState('');

  const commonPlatforms = selectedPlatforms.filter((p) => !platformOverrides[p]);
  const editorLimit = EDITOR_HARD_LIMIT;

  const charCount = contentText.length;
  const exceededPlatforms = commonPlatforms
    .map((p) => ({ platform: p, limit: platformLimits[p] ?? 3000 }))
    .filter((p) => charCount > p.limit);
  const lowestLimit = commonPlatforms.length > 0
    ? Math.min(...commonPlatforms.map((p) => platformLimits[p] ?? 3000))
    : null;

  // Panel only shows for a platform that is still selected.
  const panelPlatform = openPanel && selectedPlatforms.includes(openPanel) ? openPanel : null;

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      router.push('/login');
    }
  }, [isAuthenticated, authLoading, router]);

  useEffect(() => {
    if (user) {
      loadAccounts(user.id);
    }
  }, [user, loadAccounts]);

  // Close the floating panel on outside click / Escape.
  useEffect(() => {
    if (!openPanel) return;
    const onMouseDown = (e: MouseEvent) => {
      if (publishToRef.current && !publishToRef.current.contains(e.target as Node)) {
        setOpenPanel(null);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpenPanel(null);
    };
    document.addEventListener('mousedown', onMouseDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onMouseDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [openPanel]);

  // Restore last used platforms once the user is known.
  useEffect(() => {
    if (!user || prefsRestored) return;
    try {
      const raw = localStorage.getItem(lastUsedKey(user.id));
      if (raw) {
        const parsed = JSON.parse(raw);
        const platforms: string[] = Array.isArray(parsed.platforms)
          ? parsed.platforms.filter((p: string) => (ALL_PLATFORMS as readonly string[]).includes(p))
          : [];
        setSelectedPlatforms(platforms);
        if (platforms.length > 0) setPreviewPlatform(platforms[0]);
        pendingAccountIdsRef.current = Array.isArray(parsed.accounts) ? parsed.accounts : null;
      }
    } catch {
      // ignore corrupted storage
    }
    setPrefsRestored(true);
  }, [user, prefsRestored]);

  // Once accounts are loaded, restore last used accounts.
  useEffect(() => {
    if (!prefsRestored || accountsRestored || accounts.length === 0) return;
    const ids = new Set<string>();
    for (const platform of selectedPlatforms) {
      const platformAccounts = accounts.filter((a) => a.platform === platform);
      const remembered = platformAccounts.filter((a) => pendingAccountIdsRef.current?.includes(a.id));
      (remembered.length > 0 ? remembered : platformAccounts).forEach((a) => ids.add(a.id));
    }
    setSelectedAccounts(Array.from(ids));
    setAccountsRestored(true);
  }, [prefsRestored, accountsRestored, accounts, selectedPlatforms]);

  // Persist selection whenever it changes (after restore finished).
  useEffect(() => {
    if (!user || !prefsRestored) return;
    try {
      localStorage.setItem(
        lastUsedKey(user.id),
        JSON.stringify({
          platforms: selectedPlatforms,
          accounts: accountsRestored ? selectedAccounts : pendingAccountIdsRef.current ?? [],
        })
      );
    } catch {
      // storage full / blocked — not critical
    }
  }, [user, prefsRestored, accountsRestored, selectedPlatforms, selectedAccounts]);

  // ===== [NEW] Draft prefill =====
  // Read ?draft=<id> (window.location avoids needing a Suspense boundary).
  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get('draft');
    if (id) setDraftId(id);
  }, []);

  // Make sure posts are loaded even on a direct page refresh.
  useEffect(() => {
    if (user && draftId) loadPosts(user.id);
  }, [user, draftId, loadPosts]);

  // Prefill once, after last-used prefs are restored so the draft wins.
  useEffect(() => {
    if (!draftId || draftLoadedRef.current || !prefsRestored) return;
    const post = posts.find((p) => p.id === draftId);
    if (!post) return;
    draftLoadedRef.current = true;

    const extra = post as unknown as {
      location?: string | null;
      internalNotes?: string | null;
      platformOverrides?: Record<string, PlatformOverrideValue> | null;
    };

    setContentText(post.content);
    setContentHtml(textToHtml(post.content));
    setEditorKey((k) => k + 1); // remount editor so it picks up the new content

    const platforms = (post.platforms ?? []).filter((p: string) =>
      (ALL_PLATFORMS as readonly string[]).includes(p)
    );
    setSelectedPlatforms(platforms);
    setPreviewPlatform(platforms[0] ?? 'linkedin');

    // Let the existing accounts-restore effect select all accounts of these platforms.
    pendingAccountIdsRef.current = null;
    setAccountsRestored(false);

    setMediaUrls(post.mediaUrls ?? []);
    setLocation(extra.location ?? null);
    if (extra.internalNotes) {
      setInternalNotes(extra.internalNotes);
      setShowNotes(true);
    }
    setPlatformOverrides(extra.platformOverrides ?? {});
  }, [draftId, posts, prefsRestored]);

  useEffect(() => {
    if (selectedPlatforms.length === 0) return;
    if (!selectedPlatforms.includes(previewPlatform)) {
      setPreviewPlatform(selectedPlatforms[0]);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedPlatforms]);

  useEffect(() => {
    if (mediaUrls.length > 0 || !selectedPlatforms.includes('instagram')) {
      setShowImageRequirement(false);
    }
  }, [mediaUrls, selectedPlatforms]);

  const handleTogglePlatform = (platform: string) => {
    const wasSelected = selectedPlatforms.includes(platform);

    setSelectedPlatforms((prev) =>
      wasSelected ? prev.filter((p) => p !== platform) : [...prev, platform]
    );

    const platformAccountIds = accounts
      .filter((a) => a.platform === platform)
      .map((a) => a.id);

    setSelectedAccounts((prev) =>
      wasSelected
        ? prev.filter((id) => !platformAccountIds.includes(id))
        : Array.from(new Set([...prev, ...platformAccountIds]))
    );

    if (wasSelected) {
      if (openPanel === platform) setOpenPanel(null);
      setPlatformOverrides((prev) => {
        if (!(platform in prev)) return prev;
        const next = { ...prev };
        delete next[platform];
        return next;
      });
    }
  };

  // Unchecking the last account of a platform also drops the platform.
  const handleToggleAccount = (accountId: string) => {
    const account = accounts.find((a) => a.id === accountId);
    if (!account) return;

    const wasChecked = selectedAccounts.includes(accountId);
    const nextSelectedAccounts = wasChecked
      ? selectedAccounts.filter((id) => id !== accountId)
      : [...selectedAccounts, accountId];

    setSelectedAccounts(nextSelectedAccounts);

    if (wasChecked) {
      const platform = account.platform;
      const stillHasSelectedAccount = accounts.some(
        (a) => a.platform === platform && nextSelectedAccounts.includes(a.id)
      );

      if (!stillHasSelectedAccount) {
        setSelectedPlatforms((prev) => prev.filter((p) => p !== platform));
        setPlatformOverrides((prev) => {
          if (!(platform in prev)) return prev;
          const next = { ...prev };
          delete next[platform];
          return next;
        });
      }
    }
  };

  // "All / None" inside the panel. With zero accounts nothing can be published,
  // so "None" deselects the platform entirely.
  const handleSelectAllAccountsOf = (platform: string) => {
    const ids = accounts.filter((a) => a.platform === platform).map((a) => a.id);
    setSelectedAccounts((prev) => Array.from(new Set([...prev, ...ids])));
  };

  const handleClearAccountsOf = (platform: string) => {
    handleTogglePlatform(platform); // deselects platform + its accounts + override
  };

  const handleSelectAllPlatforms = () => {
    const allSelected = ALL_PLATFORMS.every((p) => selectedPlatforms.includes(p));
    if (allSelected) {
      setSelectedPlatforms([]);
      setSelectedAccounts([]);
      setPlatformOverrides({});
      setOpenPanel(null);
    } else {
      setSelectedPlatforms([...ALL_PLATFORMS]);
      setSelectedAccounts(accounts.map((a) => a.id));
    }
  };

  const handleImageSelected = async (file: File) => {
    if (!user) return;

    if (!file.type.startsWith('image/')) {
      setError('Please select an image file');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError('Image must be under 5MB');
      return;
    }

    try {
      setIsUploading(true);
      setError('');
      const url = await uploadPostImage(file, user.id);
      setMediaUrls((prev) => [...prev, url]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to upload image');
    } finally {
      setIsUploading(false);
    }
  };

  // Called by the Employee Post Studio: puts the caption in the editor and uploads the generated image
  const handleEmployeePost = async (caption: string, image: File) => {
    if (caption) {
      setContentText(caption);
      setContentHtml(textToHtml(caption));
      setEditorKey((k) => k + 1); // remount editor so it picks up the new caption
    }
    await handleImageSelected(image); // reuses your existing upload + 5MB/type checks
  };

  // Receives the finished post from /employee-post
  const handoffDoneRef = useRef(false);
  useEffect(() => {
    if (!user || handoffDoneRef.current) return;
    handoffDoneRef.current = true;
    void consumeEmployeePost().then((r) => {
      if (r) void handleEmployeePost(r.caption, r.file);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  const handleImageEdited = async (sourceUrl: string, file: File) => {
    if (!user) return;

    try {
      setIsUploading(true);
      setError('');
      const newUrl = await uploadPostImage(file, user.id);
      setMediaUrls((prev) => prev.map((u) => (u === sourceUrl ? newUrl : u)));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save edited image');
    } finally {
      setIsUploading(false);
    }
  };

  const handleRemoveImage = (url: string) => {
    setMediaUrls((prev) => prev.filter((u) => u !== url));
  };

  // ===== Override handlers =====
  const handleSaveOverride = (platform: string, value: PlatformOverrideValue) => {
    setPlatformOverrides((prev) => ({ ...prev, [platform]: value }));
  };

  const handleResetOverride = (platform: string) => {
    setPlatformOverrides((prev) => {
      if (!(platform in prev)) return prev;
      const next = { ...prev };
      delete next[platform];
      return next;
    });
  };

  // Open the override editor and close the floating panel.
  const openCustomize = (platform: string) => {
    setOpenPanel(null);
    setOverrideModalPlatform(platform);
  };

  const buildOverridesPayload = () => {
    const payload: Record<string, PlatformOverrideValue> = {};
    for (const platform of selectedPlatforms) {
      if (platformOverrides[platform]) {
        payload[platform] = platformOverrides[platform];
      }
    }
    return payload;
  };

  // [CHANGED] If we're editing a draft, the old draft is replaced (no duplicates).
  const handleSaveDraft = async () => {
    if (!user || !contentText.trim()) {
      setError('Please write something');
      return;
    }
    try {
      setError('');
      setSuccess('');
      const post = await createPost(
        user.id,
        contentText,
        selectedPlatforms,
        mediaUrls,
        location ?? undefined,
        internalNotes.trim() || undefined,
        buildOverridesPayload()
      );
      if (draftId) await deletePost(draftId);
      setDraftId(post.id);
      setSuccess('Draft saved successfully!');
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save draft');
    }
  };

  const handlePublish = async () => {
    if (!user || !contentText.trim()) {
      setError('Please write something');
      return;
    }
    if (exceededPlatforms.length > 0) {
      setError(
        `Post is too long for ${exceededPlatforms
          .map((p) => platformMeta[p.platform].label)
          .join(', ')}. Shorten it or customize those platforms.`
      );
      return;
    }
    if (
      selectedPlatforms.includes('instagram') &&
      !platformOverrides.instagram &&
      mediaUrls.length === 0
    ) {
      setShowImageRequirement(true);
      setError('Instagram requires at least one image');
      return;
    }
    if (selectedAccounts.length === 0) {
      setError('Please select at least one account');
      return;
    }
    // [NEW] Schedule validation
    if (scheduleEnabled) {
      const when = new Date(scheduledAt);
      if (!scheduledAt || Number.isNaN(when.getTime()) || when.getTime() < Date.now() + 60_000) {
        setError('Pick a schedule time at least 1 minute in the future');
        return;
      }
    }
    try {
      setError('');
      setSuccess('');
      setIsPublishing(true);
      const post = await createPost(
        user.id,
        contentText,
        selectedPlatforms,
        mediaUrls,
        location ?? undefined,
        internalNotes.trim() || undefined,
        buildOverridesPayload()
      );

      // [CHANGED] Either schedule it (cron publishes later) or publish right now.
      if (scheduleEnabled) {
        const res = await fetch('/api/posts/schedule', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            postId: post.id,
            userId: user.id,
            accountIds: selectedAccounts,
            scheduledAt: new Date(scheduledAt).toISOString(),
          }),
        });
        const data = await res.json();
        if (!res.ok || !data.success) throw new Error(data.error || 'Failed to schedule');
        setSuccess(`Post scheduled for ${new Date(scheduledAt).toLocaleString()}`);
      } else {
        await publishPost(post.id, selectedAccounts);
        setSuccess('Post published successfully!');
      }

      // [NEW] The draft we started from is now replaced by the real post.
      if (draftId) await deletePost(draftId);
      setDraftId(null);
      setScheduleEnabled(false);
      setScheduledAt('');

      setContentHtml('');
      setContentText('');
      // Platform/account selection is intentionally NOT reset so the
      // "last used" selection stays as the default next time.
      setMediaUrls([]);
      setLocation(null);
      setInternalNotes('');
      setShowNotes(false);
      setShowImageRequirement(false);
      setPlatformOverrides({});
      setOpenPanel(null);
      setEditorKey((k) => k + 1);
      setTimeout(() => router.push('/history'), 2000);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : scheduleEnabled
            ? 'Failed to schedule post'
            : 'Failed to publish post'
      );
    } finally {
      setIsPublishing(false);
    }
  };

  if (authLoading) {
    return (
      <AppShell>
        <div />
      </AppShell>
    );
  }

  if (!isAuthenticated) return null;

  const previewAccount = accounts.find(
    (a) => a.platform === previewPlatform && selectedAccounts.includes(a.id)
  ) ?? accounts.find((a) => a.platform === previewPlatform);

  const previewOverride = platformOverrides[previewPlatform];
  const previewText = previewOverride ? previewOverride.text : contentText;
  const previewMedia = previewOverride && previewOverride.mediaUrls.length > 0
    ? previewOverride.mediaUrls
    : mediaUrls;

  const previewName = previewAccount?.accountName ?? user?.name ?? 'Your account';
  const previewInitial = previewName.slice(0, 1).toUpperCase();
  const hasPreviewMedia = previewMedia.length > 0;
  const previewTextNode = previewText.trim()
    ? previewText
    : <span className="text-muted-foreground/70">Your post will appear here...</span>;

  const devtoParts = splitDevtoTitleAndBody(previewText);
  const devtoTags = extractDevtoTags(previewText);

  const hashnodeParts = splitHashnodeTitleAndBody(previewText);
  const hashnodeTags = extractHashnodeTags(previewText);

  const renderPreviewBody = () => {
    switch (previewPlatform) {
      case 'instagram':
        return (
          <div className="border border-border rounded-lg overflow-hidden bg-background">
            <div className="flex items-center gap-2.5 p-3">
              <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-amber-400 via-pink-500 to-purple-600 p-[2px] shrink-0">
                <div className="w-full h-full rounded-full bg-background flex items-center justify-center text-[10px] font-semibold text-foreground">
                  {previewInitial}
                </div>
              </div>
              <span className="text-sm font-semibold text-foreground flex-1 truncate">{previewName}</span>
              <MoreHorizontal className="w-4 h-4 text-muted-foreground shrink-0" />
            </div>
            <div className="w-full aspect-square bg-muted flex items-center justify-center overflow-hidden">
              {hasPreviewMedia ? (
                <img src={previewMedia[0]} alt="Post preview" className="w-full h-full object-cover" />
              ) : (
                <span className="text-xs text-muted-foreground/60 px-4 text-center">Instagram needs at least one image</span>
              )}
            </div>
            <div className="flex items-center justify-between px-3 pt-2.5">
              <div className="flex items-center gap-3.5 text-foreground">
                <Heart className="w-[22px] h-[22px]" />
                <MessageCircle className="w-[22px] h-[22px]" />
                <Send className="w-[22px] h-[22px]" />
              </div>
              <Bookmark className="w-[22px] h-[22px] text-foreground" />
            </div>
            <div className="px-3 pt-2 pb-3 text-sm text-foreground whitespace-pre-wrap break-words">
              <span className="font-semibold mr-1.5">{previewName}</span>
              {previewTextNode}
            </div>
          </div>
        );

      case 'linkedin':
        return (
          <div className="border border-border rounded-lg overflow-hidden bg-background">
            <div className="flex items-start gap-2.5 p-3.5">
              <div className="w-11 h-11 rounded-full bg-muted flex items-center justify-center text-sm font-semibold text-muted-foreground shrink-0">
                {previewInitial}
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-sm font-semibold text-foreground truncate">{previewName}</div>
                <div className="text-xs text-muted-foreground truncate">Your professional headline</div>
                <div className="flex items-center gap-1 text-[11px] text-muted-foreground mt-0.5">
                  <span>Just now</span>
                  <span>•</span>
                  <Globe2 className="w-3 h-3" />
                </div>
              </div>
            </div>
            <div className="px-3.5 pb-3 text-sm text-foreground whitespace-pre-wrap break-words">
              {previewTextNode}
            </div>
            {hasPreviewMedia && (
              <img src={previewMedia[0]} alt="Post preview" className="w-full max-h-80 object-cover" />
            )}
            <div className="flex items-center justify-around px-2 py-2 border-t border-border text-xs text-muted-foreground">
              <span className="flex items-center gap-1.5"><ThumbsUp className="w-4 h-4" />Like</span>
              <span className="flex items-center gap-1.5"><MessageCircle className="w-4 h-4" />Comment</span>
              <span className="flex items-center gap-1.5"><Repeat2 className="w-4 h-4" />Repost</span>
              <span className="flex items-center gap-1.5"><Send className="w-4 h-4" />Send</span>
            </div>
          </div>
        );

      case 'threads':
        return (
          <div className="border border-border rounded-lg overflow-hidden bg-background p-3.5">
            <div className="flex gap-2.5">
              <div className="w-8 h-8 rounded-full bg-muted flex items-center justify-center text-xs font-semibold text-muted-foreground shrink-0">
                {previewInitial}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-foreground truncate">{previewName}</span>
                  <span className="text-xs text-muted-foreground shrink-0">Just now</span>
                </div>
                <div className="text-sm text-foreground whitespace-pre-wrap break-words mt-0.5">
                  {previewTextNode}
                </div>
                {hasPreviewMedia && (
                  <img
                    src={previewMedia[0]}
                    alt="Post preview"
                    className="w-full max-h-72 object-cover rounded-lg mt-2.5 border border-border"
                  />
                )}
                <div className="flex items-center gap-3.5 mt-2.5 text-foreground">
                  <Heart className="w-[18px] h-[18px]" />
                  <MessageCircle className="w-[18px] h-[18px]" />
                  <Repeat2 className="w-[18px] h-[18px]" />
                  <Send className="w-[18px] h-[18px]" />
                </div>
              </div>
            </div>
          </div>
        );

      case 'bluesky':
        return (
          <div className="border border-border rounded-lg overflow-hidden bg-background p-3.5">
            <div className="flex gap-2.5">
              <div className="w-10 h-10 rounded-full bg-muted flex items-center justify-center text-sm font-semibold text-muted-foreground shrink-0">
                {previewInitial}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline gap-1.5">
                  <span className="text-sm font-semibold text-foreground truncate">{previewName}</span>
                  <span className="text-xs text-muted-foreground shrink-0">· now</span>
                </div>
                <div className="text-sm text-foreground whitespace-pre-wrap break-words mt-0.5">
                  {previewTextNode}
                </div>
                {hasPreviewMedia && (
                  <img
                    src={previewMedia[0]}
                    alt="Post preview"
                    className="w-full max-h-72 object-cover rounded-lg mt-2.5 border border-border"
                  />
                )}
                <div className="flex items-center gap-8 mt-3 text-muted-foreground">
                  <MessageCircle className="w-[18px] h-[18px]" />
                  <Repeat2 className="w-[18px] h-[18px]" />
                  <Heart className="w-[18px] h-[18px]" />
                </div>
              </div>
            </div>
          </div>
        );

      case 'mastodon':
        return (
          <div className="border border-border rounded-lg overflow-hidden bg-background p-3.5">
            <div className="flex gap-2.5">
              <div className="w-10 h-10 rounded-lg bg-[#6364FF]/15 flex items-center justify-center text-sm font-semibold text-[#6364FF] shrink-0">
                {previewInitial}
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-sm font-semibold text-foreground truncate">{previewName}</div>
                <div className="text-xs text-muted-foreground">Just now · Public</div>
                <div className="text-sm text-foreground whitespace-pre-wrap break-words mt-2">
                  {previewTextNode}
                </div>
                {hasPreviewMedia && (
                  <img
                    src={previewMedia[0]}
                    alt="Post preview"
                    className="w-full max-h-72 object-cover rounded-lg mt-2.5 border border-border"
                  />
                )}
                <div className="flex items-center gap-8 mt-3 text-muted-foreground">
                  <MessageCircle className="w-[18px] h-[18px]" />
                  <Repeat2 className="w-[18px] h-[18px]" />
                  <Heart className="w-[18px] h-[18px]" />
                  <Bookmark className="w-[18px] h-[18px]" />
                </div>
              </div>
            </div>
          </div>
        );

      case 'devto':
        return (
          <div className="border border-border rounded-lg overflow-hidden bg-background">
            {hasPreviewMedia && (
              <img src={previewMedia[0]} alt="Post preview" className="w-full max-h-56 object-cover" />
            )}
            <div className="p-3.5">
              <div className="flex items-center gap-2 mb-3">
                <div className="w-8 h-8 rounded-full bg-muted flex items-center justify-center text-xs font-semibold text-muted-foreground shrink-0">
                  {previewInitial}
                </div>
                <div className="text-xs text-muted-foreground truncate">{previewName} • Just now</div>
              </div>
              <h3 className="text-lg font-bold text-foreground leading-snug break-words">
                {devtoParts.title || (
                  <span className="text-muted-foreground/70">Your title goes on the first line</span>
                )}
              </h3>
              {devtoTags.length > 0 && (
                <div className="flex flex-wrap gap-1.5 mt-2">
                  {devtoTags.map((tag) => (
                    <span
                      key={tag}
                      className="text-xs text-muted-foreground border border-border rounded-md px-1.5 py-0.5"
                    >
                      #{tag}
                    </span>
                  ))}
                </div>
              )}
              {devtoParts.body && (
                <div className="text-sm text-foreground whitespace-pre-wrap break-words mt-3">
                  {devtoParts.body}
                </div>
              )}
              <div className="flex items-center gap-5 mt-3 pt-3 border-t border-border text-muted-foreground">
                <Heart className="w-[18px] h-[18px]" />
                <MessageCircle className="w-[18px] h-[18px]" />
                <Bookmark className="w-[18px] h-[18px] ml-auto" />
              </div>
            </div>
          </div>
        );

      case 'hashnode':
        return (
          <div className="border border-border rounded-lg overflow-hidden bg-background">
            {hasPreviewMedia && (
              <img src={previewMedia[0]} alt="Post preview" className="w-full max-h-56 object-cover" />
            )}
            <div className="p-3.5">
              <div className="flex items-center gap-2 mb-3">
                <div className="w-8 h-8 rounded-full bg-[#2962FF]/15 flex items-center justify-center text-xs font-semibold text-[#2962FF] shrink-0">
                  {previewInitial}
                </div>
                <div className="text-xs text-muted-foreground truncate">{previewName} • Just now</div>
              </div>
              <h3 className="text-xl font-bold text-foreground leading-snug break-words">
                {hashnodeParts.title || (
                  <span className="text-muted-foreground/70">Your title goes on the first line</span>
                )}
              </h3>
              {hashnodeTags.length > 0 && (
                <div className="flex flex-wrap gap-1.5 mt-2">
                  {hashnodeTags.map((tag) => (
                    <span
                      key={tag.slug}
                      className="text-xs text-[#2962FF] bg-[#2962FF]/10 rounded-full px-2 py-0.5"
                    >
                      {tag.name}
                    </span>
                  ))}
                </div>
              )}
              {hashnodeParts.body && (
                <div className="text-sm text-foreground whitespace-pre-wrap break-words mt-3">
                  {hashnodeParts.body}
                </div>
              )}
              <div className="flex items-center gap-5 mt-3 pt-3 border-t border-border text-muted-foreground">
                <Heart className="w-[18px] h-[18px]" />
                <MessageCircle className="w-[18px] h-[18px]" />
                <Bookmark className="w-[18px] h-[18px] ml-auto" />
              </div>
            </div>
          </div>
        );

      case 'google_business':
        return (
          <div className="border border-border rounded-lg overflow-hidden bg-background">
            {hasPreviewMedia && (
              <img src={previewMedia[0]} alt="Post preview" className="w-full max-h-56 object-cover" />
            )}
            <div className="p-3.5">
              <div className="flex items-center gap-2 mb-2">
                <div className="w-7 h-7 rounded-full bg-muted flex items-center justify-center text-[10px] font-semibold text-muted-foreground shrink-0">
                  {previewInitial}
                </div>
                <div className="text-xs text-muted-foreground truncate">{previewName} • Just now</div>
              </div>
              <div className="text-sm text-foreground whitespace-pre-wrap break-words">
                {previewTextNode}
              </div>
              <button
                type="button"
                className="mt-3 flex items-center gap-1 text-xs font-medium text-primary border border-primary/40 rounded-md px-3 py-1.5"
              >
                Learn more <ArrowUpRight className="w-3 h-3" />
              </button>
            </div>
          </div>
        );

      case 'google_chat':
        return (
          <div className="p-3.5 bg-muted/20 rounded-lg">
            <div className="flex items-start gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-[#00897B] flex items-center justify-center shrink-0">
                <Bot className="w-4 h-4 text-white" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline gap-1.5">
                  <span className="text-sm font-semibold text-foreground truncate">{previewName || 'Social bot'}</span>
                  <span className="text-[11px] text-muted-foreground shrink-0">Just now</span>
                </div>
                <div className="bg-background border border-border rounded-lg rounded-tl-none px-3 py-2.5 mt-1">
                  <div className="text-sm text-foreground whitespace-pre-wrap break-words">
                    {previewTextNode}
                  </div>
                  {hasPreviewMedia && (
                    <img
                      src={previewMedia[0]}
                      alt="Post preview"
                      className="w-full max-h-56 object-cover rounded-md mt-2"
                    />
                  )}
                </div>
              </div>
            </div>
          </div>
        );

      case 'facebook':
      default:
        return (
          <div className="border border-border rounded-lg overflow-hidden bg-muted/20">
            <div className="flex items-center gap-2.5 p-3.5">
              <div className="w-8 h-8 rounded-full bg-muted flex items-center justify-center text-xs font-semibold text-muted-foreground shrink-0">
                {previewInitial}
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-sm font-medium text-foreground truncate">{previewName}</div>
                <div className="text-[11px] text-muted-foreground">Just now</div>
              </div>
            </div>
            <div className="px-3.5 pb-3.5 text-sm text-foreground whitespace-pre-wrap break-words min-h-[60px]">
              {previewTextNode}
            </div>
            {hasPreviewMedia && (
              <img src={previewMedia[0]} alt="Post preview" className="w-full max-h-72 object-cover" />
            )}
            <div className="flex items-center justify-around px-3.5 py-2.5 border-t border-border text-xs text-muted-foreground">
              <span>Like</span>
              <span>Comment</span>
              <span>Share</span>
            </div>
          </div>
        );
    }
  };

  const activeOverrideModal = overrideModalPlatform
    ? {
      platform: overrideModalPlatform,
      charLimit: platformLimits[overrideModalPlatform] ?? 3000,
      requiresImage: IMAGE_REQUIRED_PLATFORMS.has(overrideModalPlatform),
    }
    : null;

  const allSelected = ALL_PLATFORMS.every((p) => selectedPlatforms.includes(p));

  // Data for the floating panel (only computed when it is open).
  const panelMeta = panelPlatform ? platformMeta[panelPlatform] : null;
  const PanelIcon = panelMeta?.icon;
  const panelAccounts = panelPlatform ? accounts.filter((a) => a.platform === panelPlatform) : [];
  const panelHasOverride = panelPlatform ? !!platformOverrides[panelPlatform] : false;

  return (
    <div className="min-h-screen bg-background">
      <AppShell>
        <main className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8 py-6">
          {/* Page header */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-5 pb-4 border-b border-border">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-primary/10 border border-primary/25 flex items-center justify-center shrink-0">
                <Sparkles className="w-5 h-5 text-primary" />
              </div>
              <div>
                <h1 className="text-2xl sm:text-3xl font-bold text-foreground tracking-tight">
                  {draftId ? 'Edit Draft' : 'Create Post'}
                </h1>
                <p className="text-sm text-muted-foreground">
                  {draftId
                    ? 'Finish your draft, then publish or schedule it'
                    : 'Write once, publish everywhere it matters'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 text-xs text-muted-foreground bg-card border border-border rounded-full px-3 py-1.5 self-start sm:self-auto">
              <span className="w-1.5 h-1.5 rounded-full bg-green-500" />
              {accounts.length} account{accounts.length === 1 ? '' : 's'} connected
            </div>
          </div>

          <ScheduledAutoPosts />

          {/* Alerts */}
          {(error || success) && (
            <div className="mb-4">
              {error && (
                <div className="flex items-start gap-2.5 p-3 bg-destructive/10 border border-destructive/30 rounded-lg">
                  <AlertCircle className="w-4 h-4 text-destructive mt-0.5 shrink-0" />
                  <p className="text-sm text-destructive">{error}</p>
                </div>
              )}
              {success && (
                <div className="flex items-start gap-2.5 p-3 bg-green-500/10 border border-green-500/30 rounded-lg">
                  <CheckCircle2 className="w-4 h-4 text-green-500 mt-0.5 shrink-0" />
                  <p className="text-sm text-green-500">{success}</p>
                </div>
              )}
            </div>
          )}

          {/* 2-column layout: Composer (with platforms inside) | Preview */}
          <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)] gap-5 items-start">
            {/* ===== Composer card (no overflow-hidden so the floating panel can overlay) ===== */}
            <div className="bg-card border border-border rounded-xl shadow-sm">
              {/* ---------- Publish-to section ---------- */}
              <div
                ref={publishToRef}
                className="relative px-5 pt-4 pb-4 border-b border-border bg-muted/10 rounded-t-xl"
              >
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <Users2 className="w-4 h-4 text-primary/70" />
                    <span className="text-sm font-semibold text-foreground">Publish to</span>
                    <span className="text-xs text-muted-foreground">
                      {selectedPlatforms.length === 0
                        ? '· pick at least one platform'
                        : `· ${selectedPlatforms.length} platform${selectedPlatforms.length === 1 ? '' : 's'}, ${selectedAccounts.length} account${selectedAccounts.length === 1 ? '' : 's'}`}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={handleSelectAllPlatforms}
                    className="text-xs font-medium text-primary hover:underline shrink-0"
                  >
                    {allSelected ? 'Clear all' : 'Select all'}
                  </button>
                </div>

                {/* One compact chip row. Selecting a platform never adds a new line. */}
                <div className="flex flex-wrap gap-2">
                  {ALL_PLATFORMS.map((platform) => {
                    const meta = platformMeta[platform];
                    const Icon = meta.icon;
                    const isSelected = selectedPlatforms.includes(platform);
                    const hasOverride = !!platformOverrides[platform];
                    const platformAccounts = accounts.filter((a) => a.platform === platform);
                    const checkedCount = platformAccounts.filter((a) => selectedAccounts.includes(a.id)).length;
                    const isPanelOpen = panelPlatform === platform;

                    return (
                      <div
                        key={platform}
                        style={isSelected ? { boxShadow: `0 0 0 2px ${meta.ring}` } : undefined}
                        className={`flex items-center rounded-full border transition-all ${isSelected
                          ? 'bg-background border-transparent'
                          : 'bg-muted/30 border-border hover:bg-muted/60'
                          }`}
                      >
                        <button
                          type="button"
                          onClick={() => handleTogglePlatform(platform)}
                          title={`${meta.label} • ${platformLimits[platform].toLocaleString()} chars${platformAccounts.length === 0 ? ' • no account connected' : ''}`}
                          className={`group flex items-center gap-2 pl-1.5 py-1.5 text-sm ${isSelected ? 'pr-2 text-foreground font-medium' : 'pr-3 text-muted-foreground'
                            }`}
                        >
                          <span
                            className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 transition-all ${isSelected ? '' : 'grayscale opacity-50 group-hover:opacity-80'
                              }`}
                            style={{ background: meta.bg }}
                          >
                            <Icon className="w-3.5 h-3.5 text-white" />
                          </span>
                          <span>{meta.label}</span>
                          {isSelected && (
                            <span
                              className={`text-[10px] tabular-nums px-1.5 py-0.5 rounded-full ${platformAccounts.length === 0
                                ? 'bg-amber-100 text-amber-700'
                                : 'bg-muted text-muted-foreground'
                                }`}
                            >
                              {platformAccounts.length === 0
                                ? 'no acct'
                                : `${checkedCount}/${platformAccounts.length}`}
                            </span>
                          )}
                          {hasOverride && (
                            <span className="w-2 h-2 rounded-full bg-amber-400 shrink-0" title="Custom version" />
                          )}
                        </button>

                        {/* Settings trigger — only for selected platforms */}
                        {isSelected && (
                          <button
                            type="button"
                            onClick={() => setOpenPanel(isPanelOpen ? null : platform)}
                            title="Accounts & customize"
                            aria-expanded={isPanelOpen}
                            className={`mr-1 w-6 h-6 flex items-center justify-center rounded-full text-muted-foreground hover:text-foreground hover:bg-muted transition-colors ${isPanelOpen ? 'bg-muted text-foreground' : ''
                              }`}
                          >
                            <ChevronDown
                              className={`w-3.5 h-3.5 transition-transform ${isPanelOpen ? 'rotate-180' : ''}`}
                            />
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* Floating accounts + customize panel (overlays, no layout shift) */}
                {panelPlatform && panelMeta && PanelIcon && (
                  <div className="absolute left-5 right-5 top-full -mt-1 z-30 rounded-xl border border-border bg-card shadow-lg animate-in fade-in-0 zoom-in-95">
                    {/* Header */}
                    <div className="flex items-center justify-between gap-3 px-4 py-3 border-b border-border">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className="w-7 h-7 rounded-full flex items-center justify-center shrink-0"
                          style={{ background: panelMeta.bg }}
                        >
                          <PanelIcon className="w-4 h-4 text-white" />
                        </span>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="text-sm font-semibold text-foreground truncate">{panelMeta.label}</span>
                            {panelHasOverride && (
                              <span className="text-[10px] font-medium text-amber-700 bg-amber-100 border border-amber-300 px-1.5 py-0.5 rounded-full">
                                Custom
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-muted-foreground">
                            Limit {platformLimits[panelPlatform].toLocaleString()} characters
                          </div>
                        </div>
                      </div>
                      {panelAccounts.length > 1 && (
                        <div className="flex items-center gap-3 text-xs shrink-0">
                          <button
                            type="button"
                            onClick={() => handleSelectAllAccountsOf(panelPlatform)}
                            className="font-medium text-primary hover:underline"
                          >
                            All
                          </button>
                          <button
                            type="button"
                            onClick={() => handleClearAccountsOf(panelPlatform)}
                            className="font-medium text-muted-foreground hover:text-destructive hover:underline"
                          >
                            None
                          </button>
                        </div>
                      )}
                    </div>

                    {/* Accounts list (scrolls if there are many) */}
                    <div className="max-h-52 overflow-y-auto p-2">
                      {panelAccounts.length === 0 ? (
                        <p className="text-xs text-amber-700 px-2 py-3">
                          No account connected.{' '}
                          <a href="/accounts" className="underline font-medium">Connect one</a>
                        </p>
                      ) : (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-1">
                          {panelAccounts.map((account) => {
                            const isChecked = selectedAccounts.includes(account.id);
                            return (
                              <button
                                key={account.id}
                                type="button"
                                onClick={() => handleToggleAccount(account.id)}
                                className={`flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-left transition-colors ${isChecked ? 'bg-primary/5 hover:bg-primary/10' : 'hover:bg-muted/60'
                                  }`}
                              >
                                <span
                                  className={`w-7 h-7 rounded-full flex items-center justify-center text-[11px] font-semibold shrink-0 transition-all ${isChecked
                                    ? 'bg-primary text-primary-foreground'
                                    : 'bg-muted text-muted-foreground grayscale opacity-60'
                                    }`}
                                >
                                  {account.accountName.slice(0, 1).toUpperCase()}
                                </span>
                                <span
                                  className={`text-sm truncate flex-1 ${isChecked ? 'text-foreground font-medium' : 'text-muted-foreground/70'
                                    }`}
                                >
                                  {account.accountName}
                                </span>
                                <span
                                  className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 ${isChecked ? 'bg-primary border-primary' : 'border-border bg-background'
                                    }`}
                                >
                                  {isChecked && <Check className="w-3 h-3 text-primary-foreground" />}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      )}
                    </div>

                    {/* Footer: customize / reset */}
                    <div className="flex items-center justify-between gap-2 px-4 py-2.5 border-t border-border bg-muted/20 rounded-b-xl">
                      <p className="text-[11px] text-muted-foreground hidden sm:block">
                        {panelHasOverride
                          ? 'This platform uses its own version of the post.'
                          : 'Using the common post.'}
                      </p>
                      <div className="flex items-center gap-1.5 ml-auto">
                        {panelHasOverride && (
                          <button
                            type="button"
                            onClick={() => handleResetOverride(panelPlatform)}
                            className="flex items-center gap-1 text-xs font-medium px-2.5 py-1.5 rounded-md text-muted-foreground hover:text-destructive hover:bg-muted transition-colors"
                          >
                            <Undo2 className="w-3.5 h-3.5" />
                            Reset
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => openCustomize(panelPlatform)}
                          className={`flex items-center gap-1.5 text-xs font-medium px-3 py-1.5 rounded-md border transition-colors ${panelHasOverride
                            ? 'text-amber-700 bg-amber-100 border-amber-300 hover:bg-amber-200'
                            : 'text-primary bg-primary/5 border-primary/30 hover:bg-primary/10'
                            }`}
                        >
                          <Pencil className="w-3.5 h-3.5" />
                          {panelHasOverride ? 'Edit custom post' : `Customize for ${panelMeta.label}`}
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* ---------- Editor ---------- */}
              <div className="p-5 space-y-3">
                {showNotes && (
                  <textarea
                    value={internalNotes}
                    onChange={(e) => setInternalNotes(e.target.value)}
                    placeholder="Internal note for your team — never sent to any platform"
                    rows={2}
                    className="w-full text-sm px-3.5 py-2.5 border border-amber-300 bg-amber-50 rounded-lg outline-none focus:border-amber-500 placeholder:text-amber-700/40 resize-none"
                  />
                )}
                {/* 
                <div className="flex justify-end">
                  <Link
                    href={`/employee-post${selectedPlatforms.length ? `?platforms=${selectedPlatforms.join(',')}` : ''}`}
                    className="flex items-center gap-1.5 text-xs font-medium text-primary bg-primary/5 border border-primary/30 hover:bg-primary/10 px-3 py-1.5 rounded-lg transition-colors"
                  >
                    <Users2 className="w-3.5 h-3.5" />
                    Employee post
                  </Link>
                </div> */}

                {/* [CHANGED] key remounts the editor when a draft is loaded / form is cleared */}
                <RichTextEditor
                  key={editorKey}
                  content={contentHtml}
                  onChange={(html, text) => {
                    setContentHtml(html);
                    setContentText(text);
                  }}
                  placeholder="What's on your mind? Share with your followers..."
                  maxLength={editorLimit}
                  mediaUrls={mediaUrls}
                  onImageUpload={handleImageSelected}
                  onEditImage={handleImageEdited}
                  onRemoveImage={handleRemoveImage}
                  isUploadingImage={isUploading}
                  availablePlatforms={[...ALL_PLATFORMS]}
                  selectedPlatforms={selectedPlatforms}
                  imageHint={showImageRequirement ? 'required for Instagram' : undefined}
                />

                {/* Limit status right under the input box */}
                {exceededPlatforms.length > 0 ? (
                  <div className="rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2.5">
                    <div className="flex items-center gap-2 text-xs font-medium text-destructive mb-2">
                      <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                      Post is too long for {exceededPlatforms.length} platform
                      {exceededPlatforms.length === 1 ? '' : 's'} — shorten it or write a custom version
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {exceededPlatforms.map(({ platform, limit }) => {
                        const meta = platformMeta[platform];
                        const Icon = meta.icon;
                        return (
                          <div
                            key={platform}
                            className="flex items-center gap-2 pl-1.5 pr-1.5 py-1 rounded-full bg-background border border-destructive/30"
                          >
                            <span
                              className="w-5 h-5 rounded-full flex items-center justify-center shrink-0"
                              style={{ background: meta.bg }}
                            >
                              <Icon className="w-3 h-3 text-white" />
                            </span>
                            <span className="text-xs text-foreground font-medium">{meta.label}</span>
                            <span className="text-xs text-destructive tabular-nums">
                              {charCount.toLocaleString()}/{limit.toLocaleString()} (+{(charCount - limit).toLocaleString()})
                            </span>
                            <button
                              type="button"
                              onClick={() => openCustomize(platform)}
                              className="flex items-center gap-1 text-[11px] font-medium text-primary bg-primary/5 border border-primary/30 hover:bg-primary/10 px-2 py-0.5 rounded-full transition-colors"
                            >
                              <Pencil className="w-3 h-3" />
                              Customize
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ) : (
                  selectedPlatforms.length > 0 && (
                    <p className="text-xs text-muted-foreground tabular-nums">
                      {charCount.toLocaleString()}
                      {lowestLimit !== null && ` / ${lowestLimit.toLocaleString()}`} characters
                      {commonPlatforms.length > 1 && ' (lowest limit among selected platforms)'}
                      {Object.keys(platformOverrides).length > 0 && (
                        <>
                          {' '}• {Object.keys(platformOverrides).length} platform
                          {Object.keys(platformOverrides).length === 1 ? ' has' : 's have'} a custom version
                        </>
                      )}
                    </p>
                  )
                )}

                {/* Schedule row */}
                <div className="flex flex-wrap items-center gap-3 rounded-lg border border-border bg-muted/10 px-3 py-2.5">

                  <label className="flex items-center gap-2 text-sm font-medium text-foreground cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={scheduleEnabled}
                      onChange={(e) => {
                        setScheduleEnabled(e.target.checked);

                        if (e.target.checked && !scheduledAt) {
                          const future = new Date(Date.now() + 60 * 60 * 1000);

                          const localValue =
                            `${future.getFullYear()}-${String(future.getMonth() + 1).padStart(2, "0")}-${String(future.getDate()).padStart(2, "0")}T${String(future.getHours()).padStart(2, "0")}:${String(future.getMinutes()).padStart(2, "0")}`;

                          setScheduledAt(localValue);
                        }
                      }}
                      className="h-4 w-4 accent-[hsl(var(--primary))]"
                    />

                    <Clock className="h-4 w-4 text-primary/70" />
                    Schedule for later
                  </label>

                  {scheduleEnabled && (
                    <ProfessionalSchedulePicker
                      value={scheduledAt}
                      onChange={setScheduledAt}
                    />
                  )}
                </div>

                {/* [NEW] Schedule row */}
                {/* <div className="flex flex-wrap items-center gap-3 rounded-lg border border-border bg-muted/10 px-3 py-2.5">
                  <label className="flex items-center gap-2 text-sm font-medium text-foreground cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={scheduleEnabled}
                      onChange={(e) => {
                        setScheduleEnabled(e.target.checked);
                        if (e.target.checked && !scheduledAt) {
                          setScheduledAt(toLocalInput(new Date(Date.now() + 60 * 60 * 1000)));
                        }
                      }}
                      className="w-4 h-4 accent-[hsl(var(--primary))]"
                    />
                    <Clock className="w-4 h-4 text-primary/70" />
                    Schedule for later
                  </label>
                  {scheduleEnabled && (
                    <input
                      type="datetime-local"
                      value={scheduledAt}
                      min={toLocalInput(new Date())}
                      onChange={(e) => setScheduledAt(e.target.value)}
                      className="text-sm px-2.5 py-1.5 rounded-md border border-border bg-background text-foreground outline-none focus:border-primary"
                    />
                  )}
                </div> */}

                {/* Actions */}
                <div className="flex gap-3 pt-1">
                  <Button
                    onClick={handleSaveDraft}
                    disabled={isPublishing || postsLoading}
                    variant="outline"
                    className="flex-1 h-11 rounded-lg border-primary text-primary hover:bg-primary/5"
                  >
                    Save as Draft
                  </Button>
                  <Button
                    onClick={handlePublish}
                    disabled={
                      isPublishing ||
                      postsLoading ||
                      selectedAccounts.length === 0 ||
                      exceededPlatforms.length > 0
                    }
                    title={
                      exceededPlatforms.length > 0
                        ? 'Fix the character limit warnings first'
                        : undefined
                    }
                    className="flex-1 h-11 rounded-lg bg-primary hover:bg-primary/90 text-primary-foreground gap-2"
                  >
                    {isPublishing ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        {scheduleEnabled ? 'Scheduling...' : 'Publishing...'}
                      </>
                    ) : scheduleEnabled ? (
                      <>
                        <Clock className="w-4 h-4" />
                        Schedule Post
                      </>
                    ) : (
                      <>
                        <Send className="w-4 h-4" />
                        Publish Now
                      </>
                    )}
                  </Button>
                </div>
              </div>
            </div>

            {/* ===== Preview ===== */}
            <div className="bg-card border border-border rounded-xl shadow-sm xl:sticky xl:top-6 overflow-hidden">
              <div className="px-5 pt-4 pb-3 flex items-center justify-between border-b border-border">
                <div className="flex items-center gap-2">
                  <Eye className="w-4 h-4 text-primary/70" />
                  <span className="text-sm font-semibold text-foreground">Preview</span>
                </div>
                {previewOverride && (
                  <span className="text-[11px] font-medium text-amber-700 bg-amber-100 border border-amber-300 px-2 py-0.5 rounded-full">
                    Custom version
                  </span>
                )}
              </div>

              {selectedPlatforms.length > 0 && (
                <div className="flex items-center gap-1.5 px-5 pt-3 pb-1 flex-wrap">
                  {selectedPlatforms.map((platform) => {
                    const meta = platformMeta[platform];
                    const Icon = meta.icon;
                    const isActive = previewPlatform === platform;
                    const isCustom = !!platformOverrides[platform];
                    return (
                      <button
                        key={platform}
                        type="button"
                        onClick={() => setPreviewPlatform(platform)}
                        className={`relative w-8 h-8 rounded-full flex items-center justify-center transition-all ${isActive ? 'ring-2 ring-primary ring-offset-2 ring-offset-background' : 'opacity-50 hover:opacity-100'
                          }`}
                        style={{ background: meta.bg }}
                        title={isCustom ? `${meta.label} (custom version)` : meta.label}
                      >
                        <Icon className="w-4 h-4 text-white" />
                        {isCustom && (
                          <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-amber-400 border border-card" />
                        )}
                      </button>
                    );
                  })}
                </div>
              )}

              <div className="p-5 max-h-[calc(100vh-14rem)] overflow-y-auto">
                {selectedPlatforms.length === 0 ? (
                  <p className="text-sm text-muted-foreground text-center py-10">
                    Select a platform to preview your post
                  </p>
                ) : (
                  renderPreviewBody()
                )}
              </div>
            </div>
          </div>
        </main>
      </AppShell>

      {activeOverrideModal && user && (
        <PlatformOverrideEditor
          open={true}
          platform={activeOverrideModal.platform}
          userId={user.id}
          charLimit={activeOverrideModal.charLimit}
          requiresImage={activeOverrideModal.requiresImage}
          commonValue={{ html: contentHtml, text: contentText, mediaUrls }}
          existingOverride={platformOverrides[activeOverrideModal.platform] ?? null}
          onClose={() => setOverrideModalPlatform(null)}
          onSave={handleSaveOverride}
          onReset={handleResetOverride}
        />
      )}
    </div>
  );
}