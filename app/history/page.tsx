'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import type { ComponentType } from 'react';
import {
  AtSign,
  MessageCircleMore,
  Search,
  X,
  LayoutList,
  Send,
  CalendarClock,
  FileText,
  AlertCircle,
  CheckCircle2,
  Pencil,
  Trash2,
  PenSquare,
  Clock,
  Loader2,
} from 'lucide-react';
import { useAuth } from '@/store/AuthContext';
import { usePosts } from '@/store/PostsContext';
import { Button } from '@/components/ui/button';
import { Post } from '@/types';
import { AppShell } from '@/components/layout/AppShell';
import { PostContent } from '@/components/features/PostContent';
import { LinkedinIcon, InstagramIcon, FacebookIcon } from '@/components/features/SocialIcons';
import { BlueskyIcon } from '@/components/features/BlueskyIcon';
import { GoogleBusinessIcon } from '@/components/features/GoogleBusinessIcon';
import { DevtoIcon } from '@/components/features/DevtoIcon';
import { MastodonIcon } from '@/components/features/MastodonIcon';
import { HashnodeIcon } from '@/components/features/HashnodeIcon';

type PlatformIcon = ComponentType<{ className?: string }>;
type Filter = 'all' | 'published' | 'scheduled' | 'draft' | 'failed';

const PAGE_SIZE = 10;

const platformMeta: Record<string, { label: string; icon: PlatformIcon; bg: string }> = {
  facebook: { label: 'Facebook', icon: FacebookIcon, bg: '#1877F2' },
  instagram: {
    label: 'Instagram',
    icon: InstagramIcon,
    bg: 'radial-gradient(circle at 30% 107%, #fdf497 0%, #fdf497 5%, #fd5949 45%, #d6249f 60%, #285aeb 90%)',
  },
  linkedin: { label: 'LinkedIn', icon: LinkedinIcon, bg: '#0A66C2' },
  threads: { label: 'Threads', icon: AtSign, bg: '#000000' },
  bluesky: { label: 'Bluesky', icon: BlueskyIcon, bg: '#000000' },
  mastodon: { label: 'Mastodon', icon: MastodonIcon, bg: '#6364FF' },
  devto: { label: 'Dev.to', icon: DevtoIcon, bg: '#0A0A0A' },
  hashnode: { label: 'Hashnode', icon: HashnodeIcon, bg: '#2962FF' },
  google_business: { label: 'Google Business', icon: GoogleBusinessIcon, bg: '#1E293B' },
  google_chat: { label: 'Google Chat', icon: MessageCircleMore, bg: '#00897B' },
};

const statusConfig: Record<string, { label: string; badge: string; accent: string }> = {
  published: {
    label: 'Published',
    badge: 'bg-green-500/10 text-green-500 border-green-500/30',
    accent: 'border-l-green-500',
  },
  scheduled: {
    label: 'Scheduled',
    badge: 'bg-blue-500/10 text-blue-500 border-blue-500/30',
    accent: 'border-l-blue-500',
  },
  draft: {
    label: 'Draft',
    badge: 'bg-amber-500/10 text-amber-500 border-amber-500/30',
    accent: 'border-l-amber-500',
  },
  // failed: {
  //   label: 'Failed',
  //   badge: 'bg-destructive/10 text-destructive border-destructive/30',
  //   accent: 'border-l-destructive',
  // },
};

const filterCards: {
  key: Filter;
  label: string;
  icon: PlatformIcon;
  gradient: string;
  iconColor: string;
  ring: string;
}[] = [
  {
    key: 'all',
    label: 'All',
    icon: LayoutList,
    gradient: 'from-slate-500/25 via-slate-500/10 to-transparent',
    iconColor: 'text-slate-400',
    ring: 'ring-slate-400/60',
  },
  {
    key: 'published',
    label: 'Published',
    icon: Send,
    gradient: 'from-emerald-500/25 via-emerald-500/10 to-transparent',
    iconColor: 'text-emerald-500',
    ring: 'ring-emerald-500/60',
  },
  {
    key: 'scheduled',
    label: 'Scheduled',
    icon: CalendarClock,
    gradient: 'from-blue-500/25 via-blue-500/10 to-transparent',
    iconColor: 'text-blue-500',
    ring: 'ring-blue-500/60',
  },
  {
    key: 'draft',
    label: 'Drafts',
    icon: FileText,
    gradient: 'from-amber-500/25 via-amber-500/10 to-transparent',
    iconColor: 'text-amber-500',
    ring: 'ring-amber-500/60',
  },
  // {
  //   key: 'failed',
  //   label: 'Failed',
  //   icon: AlertCircle,
  //   gradient: 'from-rose-500/25 via-rose-500/10 to-transparent',
  //   iconColor: 'text-rose-500',
  //   ring: 'ring-rose-500/60',
  // },
];

// Post ka sabse relevant time: published > scheduled > created
const getPostTime = (post: Post): number => {
  const value = post.publishedAt ?? post.scheduledAt ?? post.createdAt;
  if (!value) return 0;
  const time = new Date(value as unknown as string).getTime();
  return Number.isNaN(time) ? 0 : time;
};

const formatDateTime = (value: unknown) =>
  new Date(value as string).toLocaleString(undefined, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

const formatRelative = (value: unknown): string => {
  const diff = Date.now() - new Date(value as string).getTime();
  const abs = Math.abs(diff);
  const mins = Math.round(abs / 60000);
  const hours = Math.round(abs / 3600000);
  const days = Math.round(abs / 86400000);
  const text =
    mins < 1 ? 'just now' : mins < 60 ? `${mins}m` : hours < 24 ? `${hours}h` : `${days}d`;
  if (text === 'just now') return text;
  return diff >= 0 ? `${text} ago` : `in ${text}`;
};

export default function HistoryPage() {
  const router = useRouter();
  const { user, isAuthenticated, isLoading: authLoading } = useAuth();
  const { posts, loadPosts, deletePost, isLoading } = usePosts();

  const [filter, setFilter] = useState<Filter>('all');
  const [search, setSearch] = useState('');
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      router.push('/login');
    }
  }, [isAuthenticated, authLoading, router]);

  useEffect(() => {
    if (user) loadPosts(user.id);
  }, [user, loadPosts]);

  const counts = useMemo(() => {
    const c: Record<Filter, number> = { all: posts.length, published: 0, scheduled: 0, draft: 0, failed: 0 };
    for (const p of posts) {
      if (p.status in c) c[p.status as Filter] += 1;
    }
    return c;
  }, [posts]);

  const filteredPosts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return posts
      .filter((p) => filter === 'all' || p.status === filter)
      .filter((p) => !q || (p.content ?? '').toLowerCase().includes(q))
      .sort((a, b) => getPostTime(b) - getPostTime(a));
  }, [posts, filter, search]);

  const visiblePosts = filteredPosts.slice(0, visibleCount);

  const changeFilter = (next: Filter) => {
    setFilter(next);
    setVisibleCount(PAGE_SIZE);
  };

  const changeSearch = (value: string) => {
    setSearch(value);
    setVisibleCount(PAGE_SIZE);
  };

  const handleDelete = async (postId: string) => {
    if (!confirm('Are you sure you want to delete this post?')) return;

    setError('');
    setSuccess('');
    setDeletingId(postId);

    try {
      await deletePost(postId);
      setSuccess('Post deleted successfully');
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete post');
    } finally {
      setDeletingId(null);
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

  return (
    <div className="min-h-screen bg-background">
      <AppShell>
        <main className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-5">
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold text-foreground">Post History</h1>
              <p className="text-sm text-muted-foreground">View and manage all your posts</p>
            </div>
            <Button
              onClick={() => router.push('/compose')}
              className="gap-2 bg-primary hover:bg-primary/90 text-primary-foreground self-start sm:self-auto"
            >
              <PenSquare className="w-4 h-4" />
              Create Post
            </Button>
          </div>

          {/* Alerts */}
          {error && (
            <div role="alert" className="flex items-start gap-2.5 p-3 bg-destructive/10 border border-destructive/30 rounded-lg">
              <AlertCircle className="w-4 h-4 text-destructive mt-0.5 shrink-0" />
              <p className="text-sm text-destructive">{error}</p>
            </div>
          )}
          {success && (
            <div role="status" className="flex items-start gap-2.5 p-3 bg-green-500/10 border border-green-500/30 rounded-lg">
              <CheckCircle2 className="w-4 h-4 text-green-500 mt-0.5 shrink-0" />
              <p className="text-sm text-green-500">{success}</p>
            </div>
          )}

          {/* Gradient filter cards (click to filter) */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
            {filterCards.map(({ key, label, icon: Icon, gradient, iconColor, ring }) => {
              const active = filter === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => changeFilter(key)}
                  aria-pressed={active}
                  className={`relative overflow-hidden text-left rounded-xl border border-border bg-gradient-to-br ${gradient} px-4 py-3 transition-all hover:-translate-y-0.5 hover:shadow-md focus-visible:outline-2 focus-visible:outline-primary ${
                    active ? `ring-2 ${ring} shadow-md` : ''
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <p className="text-xs font-medium text-muted-foreground">{label}</p>
                      <p className="text-2xl font-bold text-foreground leading-tight tabular-nums">
                        {counts[key]}
                      </p>
                    </div>
                    <div className={`w-9 h-9 rounded-lg bg-background/60 backdrop-blur flex items-center justify-center shrink-0 ${iconColor}`}>
                      <Icon className="w-[18px] h-[18px]" />
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Search */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => changeSearch(e.target.value)}
              placeholder="Search in your posts..."
              aria-label="Search posts"
              className="w-full h-10 pl-9 pr-9 text-sm rounded-lg border border-border bg-card text-foreground outline-none focus:border-primary placeholder:text-muted-foreground/60"
            />
            {search && (
              <button
                type="button"
                onClick={() => changeSearch('')}
                aria-label="Clear search"
                className="absolute right-2 top-1/2 -translate-y-1/2 w-6 h-6 flex items-center justify-center rounded-md text-muted-foreground hover:text-foreground hover:bg-muted"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Posts list */}
          {visiblePosts.length > 0 ? (
            <>
              <p className="text-xs text-muted-foreground">
                Showing {visiblePosts.length} of {filteredPosts.length} post
                {filteredPosts.length === 1 ? '' : 's'}
              </p>

              <ul className="space-y-3">
                {visiblePosts.map((post) => {
                  const status = statusConfig[post.status];
                  const failReason = (post as unknown as { error?: string | null }).error;
                  const isDeleting = deletingId === post.id;

                  return (
                    <li
                      key={post.id}
                      className={`bg-card border border-border border-l-4 ${
                        status?.accent ?? 'border-l-border'
                      } rounded-lg p-4 hover:border-primary/50 transition-colors ${
                        isDeleting ? 'opacity-50' : ''
                      }`}
                    >
                      <div className="flex gap-3">
                        {post.mediaUrls?.[0] && (
                          <img
                            src={post.mediaUrls[0]}
                            alt="post media"
                            className="w-16 h-16 sm:w-20 sm:h-20 object-cover rounded-lg border border-border shrink-0"
                          />
                        )}

                        <div className="flex-1 min-w-0">
                          {/* Top row: status + time */}
                          <div className="flex items-center justify-between gap-2 mb-2">
                            <span
                              className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold border ${
                                status?.badge ?? 'bg-muted text-muted-foreground border-border'
                              }`}
                            >
                              {status?.label ?? post.status}
                            </span>
                            <span
                              className="flex items-center gap-1 text-[11px] text-muted-foreground shrink-0"
                              title={formatDateTime(post.publishedAt ?? post.scheduledAt ?? post.createdAt)}
                            >
                              <Clock className="w-3 h-3" />
                              {post.status === 'scheduled' && post.scheduledAt
                                ? `Goes live ${formatRelative(post.scheduledAt)}`
                                : formatRelative(post.publishedAt ?? post.createdAt)}
                            </span>
                          </div>

                          {/* line-clamp-3 hata diya: Show more/less PostContent khud handle karta hai */}
                          <PostContent
                            content={post.content}
                            className="text-foreground text-sm mb-2.5"
                          />

                          {/* Platforms */}
                          <div className="flex flex-wrap gap-1.5">
                            {post.platforms.map((platform) => {
                              const meta = platformMeta[platform];
                              const Icon = meta?.icon;
                              if (!meta || !Icon) {
                                return (
                                  <span
                                    key={platform}
                                    className="inline-block text-xs px-2 py-0.5 bg-primary/10 text-primary rounded capitalize"
                                  >
                                    {platform.replace('_', ' ')}
                                  </span>
                                );
                              }
                              return (
                                <span
                                  key={platform}
                                  className="inline-flex items-center gap-1.5 text-xs font-medium pl-0.5 pr-2 py-0.5 bg-muted/40 border border-border text-foreground rounded-full"
                                >
                                  <span
                                    className="w-4 h-4 rounded-full flex items-center justify-center shrink-0 overflow-hidden"
                                    style={{ background: meta.bg }}
                                  >
                                    <Icon className="w-2.5 h-2.5 text-white" />
                                  </span>
                                  {meta.label}
                                </span>
                              );
                            })}
                          </div>

                          {/* {post.status === 'failed' && failReason && (
                            <p className="mt-3 text-xs text-destructive bg-destructive/10 border border-destructive/30 rounded-md px-3 py-2 break-words">
                              {failReason}
                            </p>
                          )} */}

                          {/* Footer: timestamps + actions */}
                          <div className="flex flex-wrap items-center justify-between gap-2 mt-3 pt-3 border-t border-border">
                            <div className="flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-muted-foreground">
                              <span>Created: {formatDateTime(post.createdAt)}</span>
                              {post.publishedAt && <span>Published: {formatDateTime(post.publishedAt)}</span>}
                              {post.scheduledAt && <span>Scheduled: {formatDateTime(post.scheduledAt)}</span>}
                            </div>

                            <div className="flex items-center gap-1.5">
                              {post.status === 'draft' && (
                                <Button
                                  onClick={() => router.push(`/compose?draft=${post.id}`)}
                                  variant="outline"
                                  size="sm"
                                  className="h-8 gap-1.5 border-primary text-primary hover:bg-primary/10"
                                >
                                  <Pencil className="w-3.5 h-3.5" />
                                  Edit & Publish
                                </Button>
                              )}
                              <Button
                                onClick={() => handleDelete(post.id)}
                                disabled={isDeleting}
                                variant="ghost"
                                size="sm"
                                className="h-8 gap-1.5 text-destructive hover:bg-destructive/10"
                              >
                                {isDeleting ? (
                                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                                ) : (
                                  <Trash2 className="w-3.5 h-3.5" />
                                )}
                                Delete
                              </Button>
                            </div>
                          </div>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>

              {filteredPosts.length > visibleCount && (
                <div className="flex justify-center pt-1">
                  <Button
                    onClick={() => setVisibleCount((c) => c + PAGE_SIZE)}
                    variant="outline"
                    className="border-border text-muted-foreground hover:border-primary hover:text-foreground"
                  >
                    Load more ({filteredPosts.length - visibleCount} remaining)
                  </Button>
                </div>
              )}
            </>
          ) : (
            <div className="bg-card border border-dashed border-border rounded-lg p-10 text-center">
              <p className="text-sm text-muted-foreground mb-4">
                {isLoading
                  ? 'Loading posts...'
                  : search
                    ? `No posts match "${search}".`
                    : filter === 'all'
                      ? 'No posts yet. Create your first post!'
                      : `No ${filter} posts found.`}
              </p>
              {!isLoading && !search && (
                <Button
                  onClick={() => router.push('/compose')}
                  className="bg-primary hover:bg-primary/90 text-primary-foreground"
                >
                  Create Post
                </Button>
              )}
              {!isLoading && search && (
                <Button variant="outline" onClick={() => changeSearch('')}>
                  Clear search
                </Button>
              )}
            </div>
          )}
        </main>
      </AppShell>
    </div>
  );
}