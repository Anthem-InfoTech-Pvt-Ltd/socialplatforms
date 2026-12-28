'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import type { ComponentType } from 'react';
import {
  AtSign,
  MessageCircleMore,
  Send,
  CalendarClock,
  FileText,
  Users,
  Plus,
  PenSquare,
  ArrowUpRight,
} from 'lucide-react';
import { useAuth } from '@/store/AuthContext';
import { usePosts } from '@/store/PostsContext';
import { useAccounts } from '@/store/AccountsContext';
import { SocialAccount } from '@/types';
import { Button } from '@/components/ui/button';
import { AppShell } from '@/components/layout/AppShell';
import { PostContent } from '@/components/features/PostContent';
import { LinkedinIcon, InstagramIcon, FacebookIcon } from '@/components/features/SocialIcons';
import { BlueskyIcon } from '@/components/features/BlueskyIcon';
import { GoogleBusinessIcon } from '@/components/features/GoogleBusinessIcon';
import { DevtoIcon } from '@/components/features/DevtoIcon';
import { MastodonIcon } from '@/components/features/MastodonIcon';
import { HashnodeIcon } from '@/components/features/HashnodeIcon';

type PlatformIcon = ComponentType<{ className?: string }>;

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

const getConnectedTime = (account: SocialAccount): number => {
  const raw = account as unknown as Record<string, unknown>;
  const value = raw.createdAt ?? raw.connectedAt ?? raw.created_at;
  if (!value) return 0;
  const time = new Date(value as string).getTime();
  return Number.isNaN(time) ? 0 : time;
};

// Post ka sabse relevant time (publish > schedule > create), sorting aur display ke liye
const getPostTime = (post: unknown): number => {
  const raw = post as Record<string, unknown>;
  const value = raw.publishedAt ?? raw.scheduledAt ?? raw.scheduled_at ?? raw.createdAt ?? raw.created_at;
  if (!value) return 0;
  const time = new Date(value as string).getTime();
  return Number.isNaN(time) ? 0 : time;
};

const statusStyle: Record<string, string> = {
  published: 'text-green-500 bg-green-500/10 border-green-500/30',
  scheduled: 'text-blue-500 bg-blue-500/10 border-blue-500/30',
  draft: 'text-amber-500 bg-amber-500/10 border-amber-500/30',
};

type SummaryCardProps = {
  label: string;
  value: number;
  hint: string;
  href: string;
  icon: PlatformIcon;
  gradient: string;
  iconColor: string;
};

function SummaryCard({ label, value, hint, href, icon: Icon, gradient, iconColor }: SummaryCardProps) {
  return (
    <Link
      href={href}
      className={`group relative overflow-hidden rounded-xl border border-border bg-gradient-to-br ${gradient} px-4 py-3 transition-all hover:-translate-y-0.5 hover:shadow-md focus-visible:outline-2 focus-visible:outline-primary`}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0">
          <p className="text-xs font-medium text-muted-foreground">{label}</p>
          <p className="text-2xl font-bold text-foreground leading-tight tabular-nums">{value}</p>
          <p className="text-[11px] text-muted-foreground truncate">{hint}</p>
        </div>
        <div className={`w-10 h-10 rounded-lg bg-background/60 backdrop-blur flex items-center justify-center shrink-0 ${iconColor}`}>
          <Icon className="w-5 h-5" />
        </div>
      </div>
      <ArrowUpRight className="absolute top-2 right-2 w-3.5 h-3.5 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
    </Link>
  );
}

export default function DashboardPage() {
  const router = useRouter();
  const { user, isAuthenticated, isLoading: authLoading } = useAuth();
  const { posts, loadPosts } = usePosts();
  const { accounts, loadAccounts } = useAccounts();
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (!authLoading && !isAuthenticated) {
      router.push('/login');
    }
  }, [isAuthenticated, authLoading, router]);

  useEffect(() => {
    if (!user) return;
    const loadData = async () => {
      try {
        await Promise.all([loadPosts(user.id), loadAccounts(user.id)]);
      } catch (error) {
        console.error('Failed to load data:', error);
      } finally {
        setIsLoading(false);
      }
    };
    loadData();
  }, [user, loadPosts, loadAccounts]);

  if (authLoading || isLoading) {
    return (
      <AppShell>
        <div className="flex items-center justify-center min-h-[calc(100vh-64px)]">
          <div className="text-center">
            <div className="w-12 h-12 border-4 border-border border-t-primary rounded-full animate-spin mx-auto mb-4" />
            <p className="text-muted-foreground">Loading dashboard...</p>
          </div>
        </div>
      </AppShell>
    );
  }

  if (!isAuthenticated) return null;

  const publishedPosts = posts.filter((p) => p.status === 'published');
  const scheduledPosts = posts.filter((p) => p.status === 'scheduled');
  const draftPosts = posts.filter((p) => p.status === 'draft');

  const publishedThisWeek = publishedPosts.filter((p) => {
    if (!p.publishedAt) return false;
    return new Date(p.publishedAt).getTime() >= Date.now() - 7 * 24 * 60 * 60 * 1000;
  }).length;

  // Newest 5 posts (kisi bhi status ke)
  const recentPosts = [...posts].sort((a, b) => getPostTime(b) - getPostTime(a)).slice(0, 5);

  const sortedAccounts = [...accounts].sort((a, b) => getConnectedTime(b) - getConnectedTime(a));

  return (
    <div className="min-h-screen bg-background">
      <AppShell>
        <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
          {/* Header + quick actions */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold text-foreground">
                Welcome back, {user?.name.split(' ')[0]}!
              </h1>
              <p className="text-sm text-muted-foreground">
                Here&apos;s what&apos;s happening with your posts
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Link href="/accounts">
                <Button variant="outline" className="gap-2 border-primary text-primary hover:bg-primary/10">
                  <Plus className="w-4 h-4" />
                  Connect Account
                </Button>
              </Link>
              <Link href="/compose">
                <Button className="gap-2 bg-primary hover:bg-primary/90 text-primary-foreground">
                  <PenSquare className="w-4 h-4" />
                  Create Post
                </Button>
              </Link>
            </div>
          </div>

          {/* Compact gradient summary cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <SummaryCard
              label="Published"
              value={publishedPosts.length}
              hint={`${publishedThisWeek} in last 7 days`}
              href="/history"
              icon={Send}
              gradient="from-emerald-500/25 via-emerald-500/10 to-transparent"
              iconColor="text-emerald-500"
            />
            <SummaryCard
              label="Scheduled"
              value={scheduledPosts.length}
              hint={scheduledPosts.length > 0 ? 'Waiting to go live' : 'Nothing scheduled'}
              href="/history"
              icon={CalendarClock}
              gradient="from-blue-500/25 via-blue-500/10 to-transparent"
              iconColor="text-blue-500"
            />
            <SummaryCard
              label="Drafts"
              value={draftPosts.length}
              hint={draftPosts.length > 0 ? 'Ready to finish' : 'No drafts saved'}
              href="/history"
              icon={FileText}
              gradient="from-amber-500/25 via-amber-500/10 to-transparent"
              iconColor="text-amber-500"
            />
            <SummaryCard
              label="Accounts"
              value={accounts.length}
              hint={accounts.length > 0 ? 'Connected & ready' : 'Connect your first'}
              href="/accounts"
              icon={Users}
              gradient="from-violet-500/25 via-violet-500/10 to-transparent"
              iconColor="text-violet-500"
            />
          </div>

          {/* Recent posts (max 5) */}
          <section>
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-lg font-bold text-foreground">Recent Posts</h2>
              <Link href="/history">
                <Button variant="ghost" size="sm" className="text-muted-foreground hover:text-foreground">
                  View all
                </Button>
              </Link>
            </div>

            {recentPosts.length > 0 ? (
              <div className="space-y-2.5">
                {recentPosts.map((post) => {
                  const time = getPostTime(post);
                  const isDraft = post.status === 'draft';
                  const card = (
                    <div className="bg-card border border-border rounded-lg p-3.5 hover:border-primary/50 transition-colors">
                      <div className="flex gap-3">
                        {post.mediaUrls?.[0] && (
                          <img
                            src={post.mediaUrls[0]}
                            alt="post media"
                            className="w-14 h-14 object-cover rounded-lg border border-border shrink-0"
                          />
                        )}
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between gap-2 mb-1.5">
                            <span
                              className={`text-[11px] font-medium capitalize px-2 py-0.5 rounded-full border ${
                                statusStyle[post.status] ?? 'text-muted-foreground bg-muted border-border'
                              }`}
                            >
                              {post.status}
                            </span>
                            {time > 0 && (
                              <span className="text-[11px] text-muted-foreground shrink-0">
                                {new Date(time).toLocaleDateString(undefined, {
                                  day: 'numeric',
                                  month: 'short',
                                  hour: '2-digit',
                                  minute: '2-digit',
                                })}
                              </span>
                            )}
                          </div>
                         <PostContent content={post.content} className="text-foreground text-sm mb-2" clampLines={2} />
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
                        </div>
                      </div>
                    </div>
                  );

                  // Draft par click karne se compose page mein edit khulta hai
                  return isDraft ? (
                    <Link key={post.id} href={`/compose?draft=${post.id}`} className="block">
                      {card}
                    </Link>
                  ) : (
                    <div key={post.id}>{card}</div>
                  );
                })}
              </div>
            ) : (
              <div className="bg-card border border-dashed border-border rounded-lg p-6 text-center">
                <p className="text-sm text-muted-foreground mb-3">No posts yet</p>
                <Link href="/compose">
                  <Button className="bg-primary hover:bg-primary/90 text-primary-foreground">
                    Create Post
                  </Button>
                </Link>
              </div>
            )}
          </section>

          {/* Connected accounts (compact) */}
          <section>
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-lg font-bold text-foreground">
                Connected Accounts
                <span className="ml-2 text-sm font-normal text-muted-foreground">{accounts.length}</span>
              </h2>
              <Link href="/accounts">
                <Button variant="outline" size="sm" className="text-primary border-primary hover:bg-primary/10">
                  Manage
                </Button>
              </Link>
            </div>

            {sortedAccounts.length > 0 ? (
              <ul className="grid gap-2 grid-cols-[repeat(auto-fill,minmax(min(100%,220px),1fr))]">
                {sortedAccounts.map((account) => {
                  const meta = platformMeta[account.platform];
                  const Icon = meta?.icon;
                  return (
                    <li
                      key={account.id}
                      className="flex items-center gap-2.5 px-3 py-2 bg-card border border-border rounded-lg"
                    >
                      <div
                        className="relative w-8 h-8 rounded-lg flex items-center justify-center shrink-0 bg-primary/10"
                        style={meta ? { background: meta.bg } : undefined}
                      >
                        {Icon ? (
                          <Icon className="w-4 h-4 text-white" />
                        ) : (
                          <span className="text-xs font-semibold text-primary capitalize">
                            {account.platform.charAt(0)}
                          </span>
                        )}
                        <span className="absolute -right-0.5 -bottom-0.5 w-2.5 h-2.5 rounded-full bg-green-500 ring-2 ring-card" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium text-foreground truncate" title={account.accountName}>
                          {account.accountName}
                        </p>
                        <p className="text-[11px] text-muted-foreground truncate">
                          {meta?.label ?? account.platform.replace('_', ' ')}
                        </p>
                      </div>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <div className="bg-card border border-dashed border-border rounded-lg p-6 text-center">
                <p className="text-sm text-muted-foreground mb-3">No accounts connected yet</p>
                <Link href="/accounts">
                  <Button className="bg-primary hover:bg-primary/90 text-primary-foreground">
                    Connect Account
                  </Button>
                </Link>
              </div>
            )}
          </section>
        </main>
      </AppShell>
    </div>
  );
}