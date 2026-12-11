'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/store/AuthContext';
import { useAccounts } from '@/store/AccountsContext';
import { Button } from '@/components/ui/button';
import { SocialAccount } from '@/types';
import { LinkedinIcon, InstagramIcon, FacebookIcon } from '@/components/features/SocialIcons';
import { GoogleBusinessIcon } from '@/components/features/GoogleBusinessIcon';
import { DevtoIcon } from '@/components/features/DevtoIcon';
import { MastodonIcon } from '@/components/features/MastodonIcon';
import { ConnectAccountModal } from '@/components/features/ConnectAccountModal';
// TODO: replace these with dedicated brand SVGs in SocialIcons.tsx once you have them —
// AtSign/Building2/MessageCircleMore from lucide-react are just placeholders for now.
import {
  AtSign,
  MessageCircleMore,
  X,
  Eye,
  EyeOff,
  ShieldCheck,
  ExternalLink,
  Loader2,
  AlertCircle,
} from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import { BlueskyIcon } from '@/components/features/BlueskyIcon';
import { HashnodeIcon } from '@/components/features/HashnodeIcon';
import type { ComponentType } from 'react';

// Any icon that accepts a className: works for lucide-react icons and for our
// own SVG icons (LinkedIn, Bluesky, Dev.to, Hashnode...).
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
  devto: { label: 'Dev.to', icon: DevtoIcon, bg: '#0A0A0A' },
  mastodon: { label: 'Mastodon', icon: MastodonIcon, bg: '#6364FF' },
  hashnode: { label: 'Hashnode', icon: HashnodeIcon, bg: '#2962FF' },
  google_business: { label: 'Google Business Profile', icon: GoogleBusinessIcon, bg: '#1E293B' },
  google_chat: { label: 'Google Chat', icon: MessageCircleMore, bg: '#00897B' },
}

// Time an account was connected, as a number. Looks for the usual field names
// so it keeps working whichever one your SocialAccount type uses.
// Accounts with no date get 0 and end up at the bottom.
const getConnectedTime = (account: SocialAccount): number => {
  const raw = account as unknown as Record<string, unknown>;
  const value = raw.createdAt ?? raw.connectedAt ?? raw.created_at;
  if (!value) return 0;
  const time = new Date(value as string).getTime();
  return Number.isNaN(time) ? 0 : time;
};

export default function AccountsPage() {
  const router = useRouter();
  const { user, isAuthenticated, isLoading: authLoading } = useAuth();
  const {
    accounts,
    loadAccounts,
    connectAccount,
    disconnectAccount,
    isLoading,
  } = useAccounts();
  const [connecting, setConnecting] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Google Chat connect popup — no OAuth redirect, just a webhook URL
  const [showChatForm, setShowChatForm] = useState(false);
  const [chatLabel, setChatLabel] = useState('');
  const [chatWebhookUrl, setChatWebhookUrl] = useState('');
  const [savingChat, setSavingChat] = useState(false);
  const [chatError, setChatError] = useState('');

  // Bluesky connect form state — no OAuth redirect, just handle + app password
  const [showBlueskyForm, setShowBlueskyForm] = useState(false);
  const [bskyHandle, setBskyHandle] = useState('');
  const [bskyAppPassword, setBskyAppPassword] = useState('');
  const [savingBluesky, setSavingBluesky] = useState(false);
  const [bskyError, setBskyError] = useState('');
  const [showBskyPassword, setShowBskyPassword] = useState(false);

  // Dev.to connect popup — just an API key
  const [showDevtoForm, setShowDevtoForm] = useState(false);
  const [devtoKey, setDevtoKey] = useState('');
  const [savingDevto, setSavingDevto] = useState(false);
  const [devtoError, setDevtoError] = useState('');

  // Mastodon connect popup — server + access token
  const [showMastodonForm, setShowMastodonForm] = useState(false);
  const [mastoServer, setMastoServer] = useState('mastodon.social');
  const [mastoToken, setMastoToken] = useState('');
  const [savingMasto, setSavingMasto] = useState(false);
  const [mastoError, setMastoError] = useState('');

  // Hashnode connect popup — just a Personal Access Token
  const [showHashnodeForm, setShowHashnodeForm] = useState(false);
  const [hashnodeToken, setHashnodeToken] = useState('');
  const [savingHashnode, setSavingHashnode] = useState(false);
  const [hashnodeError, setHashnodeError] = useState('');

  const closeBlueskyModal = () => {
    setShowBlueskyForm(false);
    setBskyHandle('');
    setBskyAppPassword('');
    setBskyError('');
    setShowBskyPassword(false);
  };

  const closeDevtoModal = () => {
    setShowDevtoForm(false);
    setDevtoKey('');
    setDevtoError('');
  };

  const closeMastodonModal = () => {
    setShowMastodonForm(false);
    setMastoToken('');
    setMastoError('');
  };

  const closeHashnodeModal = () => {
    setShowHashnodeForm(false);
    setHashnodeToken('');
    setHashnodeError('');
  };

  const closeChatModal = () => {
    setShowChatForm(false);
    setChatLabel('');
    setChatWebhookUrl('');
    setChatError('');
  };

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

  // Bluesky modal: close on Escape and lock background scroll while open
  useEffect(() => {
    if (!showBlueskyForm) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !savingBluesky) closeBlueskyModal();
    };
    document.addEventListener('keydown', onKeyDown);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = prevOverflow;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showBlueskyForm, savingBluesky]);

  // Make sure only one popup is ever open at a time
  const hideAllForms = () => {
    setShowBlueskyForm(false);
    setShowDevtoForm(false);
    setShowMastodonForm(false);
    setShowHashnodeForm(false);
    setShowChatForm(false);
  };

  const handleConnect = (
    platform:
      | 'facebook'
      | 'instagram'
      | 'linkedin'
      | 'threads'
      | 'bluesky'
      | 'devto'
      | 'mastodon'
      | 'hashnode'
      | 'google_business'
      | 'google_chat'
  ) => {
    // Hashnode has no OAuth flow — it uses a Personal Access Token, so open
    // the popup instead of redirecting anywhere.
    if (platform === 'hashnode') {
      hideAllForms();
      setShowHashnodeForm(true);
      setHashnodeError('');
      setError('');
      setSuccess('');
      return;
    }

    // Dev.to has no OAuth flow — it uses an API key, so open the popup
    // instead of redirecting anywhere.
    if (platform === 'devto') {
      hideAllForms();
      setShowDevtoForm(true);
      setDevtoError('');
      setError('');
      setSuccess('');
      return;
    }

    // Mastodon has no central OAuth app here — it uses the user's own server
    // + access token, so open the popup instead of redirecting anywhere.
    if (platform === 'mastodon') {
      hideAllForms();
      setShowMastodonForm(true);
      setMastoError('');
      setError('');
      setSuccess('');
      return;
    }

    // Bluesky has no OAuth flow here — it uses a handle + app password, so
    // open the popup instead of redirecting anywhere.
    if (platform === 'bluesky') {
      hideAllForms();
      setShowBlueskyForm(true);
      setBskyError('');
      setError('');
      setSuccess('');
      return;
    }

    // Google Chat has no OAuth flow — it's just a webhook URL, so open the
    // popup instead of redirecting anywhere.
    if (platform === 'google_chat') {
      hideAllForms();
      setShowChatForm(true);
      setChatError('');
      setError('');
      setSuccess('');
      return;
    }

    // Multiple accounts per platform are allowed — the OAuth callback routes
    // already upsert on (user_id, account_id), so a second account for the
    // same platform is saved as its own row instead of overwriting the first.
    // We just redirect into the same OAuth flow again; whichever account the
    // user picks/logs into on the provider's side gets added.
    setConnecting(platform);
    if (platform === 'facebook') {
      window.location.href = '/api/auth/facebook'
      return
    }
    if (platform === 'linkedin') {
      window.location.href = '/api/auth/linkedin'
      return
    }
    if (platform === 'instagram') {
      window.location.href = '/api/auth/instagram'
      return
    }
    if (platform === 'threads') {
      window.location.href = '/api/auth/threads'
      return
    }
    if (platform === 'google_business') {
      window.location.href = '/api/auth/google-business'
      return
    }
  }

  const handleSaveChatWebhook = async () => {
    if (!user) return;
    if (!chatWebhookUrl.trim()) {
      setChatError('Please paste the Google Chat webhook URL');
      return;
    }

    try {
      setSavingChat(true);
      setChatError('');
      setError('');
      setSuccess('');

      const res = await fetch('/api/accounts/google-chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          userId: user.id,
          label: chatLabel,
          webhookUrl: chatWebhookUrl.trim(),
        }),
      });
      const data = await res.json();

      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to save Google Chat space');
      }

      closeChatModal();
      setSuccess('Google Chat space connected successfully');
      await loadAccounts(user.id);
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      // Show the error inside the popup, where the user is looking
      setChatError(err instanceof Error ? err.message : 'Failed to connect Google Chat');
    } finally {
      setSavingChat(false);
    }
  };

  const handleSaveBluesky = async () => {
    if (!user) return;

    // Accept "@name", "name" or "name.bsky.social" — bare names get the default domain.
    let identifier = bskyHandle.trim().replace(/^@/, '');
    if (identifier && !identifier.includes('.') && !identifier.includes('@')) {
      identifier = `${identifier}.bsky.social`;
    }

    if (!identifier || !bskyAppPassword.trim()) {
      setBskyError('Please enter your Bluesky handle and app password');
      return;
    }

    try {
      setSavingBluesky(true);
      setBskyError('');
      setError('');
      setSuccess('');

      const res = await fetch('/api/accounts/bluesky', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          identifier,
          appPassword: bskyAppPassword.trim(),
        }),
      });
      const data = await res.json();

      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to connect Bluesky');
      }

      closeBlueskyModal();
      setSuccess(`Bluesky account @${data.handle} connected successfully`);
      await loadAccounts(user.id);
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      // Show the error inside the modal, where the user is looking
      setBskyError(err instanceof Error ? err.message : 'Failed to connect Bluesky');
    } finally {
      setSavingBluesky(false);
    }
  };

  const handleSaveDevto = async () => {
    if (!user) return;
    if (!devtoKey.trim()) {
      setDevtoError('Please paste your Dev.to API key');
      return;
    }

    try {
      setSavingDevto(true);
      setDevtoError('');
      setError('');
      setSuccess('');

      const res = await fetch('/api/accounts/devto', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ apiKey: devtoKey.trim() }),
      });
      const data = await res.json();

      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to connect Dev.to');
      }

      closeDevtoModal();
      setSuccess(`Dev.to account @${data.handle} connected successfully`);
      await loadAccounts(user.id);
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      // Show the error inside the popup, where the user is looking
      setDevtoError(err instanceof Error ? err.message : 'Failed to connect Dev.to');
    } finally {
      setSavingDevto(false);
    }
  };

  const handleSaveMastodon = async () => {
    if (!user) return;
    if (!mastoServer.trim() || !mastoToken.trim()) {
      setMastoError('Please enter your server and access token');
      return;
    }

    try {
      setSavingMasto(true);
      setMastoError('');
      setError('');
      setSuccess('');

      const res = await fetch('/api/accounts/mastodon', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          server: mastoServer.trim(),
          accessToken: mastoToken.trim(),
        }),
      });
      const data = await res.json();

      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to connect Mastodon');
      }

      closeMastodonModal();
      setSuccess(`Mastodon account ${data.handle} connected successfully`);
      await loadAccounts(user.id);
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      // Show the error inside the popup, where the user is looking
      setMastoError(err instanceof Error ? err.message : 'Failed to connect Mastodon');
    } finally {
      setSavingMasto(false);
    }
  };

  const handleSaveHashnode = async () => {
    if (!user) return;
    if (!hashnodeToken.trim()) {
      setHashnodeError('Please paste your Hashnode Personal Access Token');
      return;
    }

    try {
      setSavingHashnode(true);
      setHashnodeError('');
      setError('');
      setSuccess('');

      const res = await fetch('/api/accounts/hashnode', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token: hashnodeToken.trim() }),
      });
      const data = await res.json();

      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to connect Hashnode');
      }

      closeHashnodeModal();
      setSuccess(
        `Hashnode connected: ${data.count} blog${data.count === 1 ? '' : 's'} added for @${data.handle}`
      );
      // Connected, but a blog without a Pro plan can't publish — say so right away
      if (data.warning) setError(data.warning);
      await loadAccounts(user.id);
      setTimeout(() => setSuccess(''), 4000);
    } catch (err) {
      // Show the error inside the popup, where the user is looking
      setHashnodeError(err instanceof Error ? err.message : 'Failed to connect Hashnode');
    } finally {
      setSavingHashnode(false);
    }
  };

  const handleDisconnect = async (accountId: string) => {
    if (!confirm('Are you sure you want to disconnect this account?')) return;

    setError('');
    setSuccess('');

    try {
      await disconnectAccount(accountId);
      setSuccess('Account disconnected successfully');
      setTimeout(() => setSuccess(''), 3000);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to disconnect account'
      );
    }
  };

  if (authLoading) {
    return (
      <AppShell>
        <div />
      </AppShell>
    );
  }

  if (!isAuthenticated) {
    return null;
  }

  const platforms: Array<
    | 'facebook'
    | 'instagram'
    | 'linkedin'
    | 'threads'
    | 'bluesky'
    | 'devto'
    | 'mastodon'
    | 'hashnode'
    | 'google_business'
    | 'google_chat'
  > = [
    'facebook',
    'instagram',
    'linkedin',
    'threads',
    'bluesky',
    'mastodon',
    'devto',
    'hashnode',
    'google_business',
    'google_chat',
  ];
  const accountCountByPlatform = accounts.reduce<Record<string, number>>((acc, a) => {
    acc[a.platform] = (acc[a.platform] ?? 0) + 1;
    return acc;
  }, {});

  // Newest connected account first
  const sortedAccounts = [...accounts].sort(
    (a, b) => getConnectedTime(b) - getConnectedTime(a)
  );

  return (
    <div className="min-h-screen bg-background">
      <AppShell>

        <main className=" mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="mb-8">
            <h1 className="text-3xl font-bold text-foreground mb-2">
              Social Accounts
            </h1>
            <p className="text-muted-foreground">
              Connect and manage your social media accounts
            </p>
          </div>

          {/* Alerts */}
          {error && (
            <div className="mb-6 p-4 bg-destructive/10 border border-destructive/30 rounded-lg">
              <p className="text-sm text-destructive">{error}</p>
            </div>
          )}

          {success && (
            <div className="mb-6 p-4 bg-green-500/10 border border-green-500/30 rounded-lg">
              <p className="text-sm text-green-500">{success}</p>
            </div>
          )}

          {/* Available Platforms */}
          <div className="mb-8">
            <h2 className="text-xl font-bold text-foreground mb-4">
              Connect a Platform
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {platforms.map((platform) => {
                const count = accountCountByPlatform[platform] ?? 0;
                const isConnected = count > 0;
                const Icon = platformMeta[platform].icon;
                return (
                  <div
                    key={platform}
                    className="bg-card border border-border rounded-lg p-6 flex flex-col items-center text-center"
                  >
                    <div
                      className="w-16 h-16 rounded-lg flex items-center justify-center mb-4"
                      style={{ background: platformMeta[platform].bg }}
                    >
                      <Icon className="w-7 h-7 text-white" />
                    </div>
                    <h3 className="font-semibold text-foreground capitalize mb-2">
                      {platformMeta[platform].label}
                    </h3>
                    <p className="text-sm text-muted-foreground mb-4">
                      {isConnected
                        ? `${count} account${count === 1 ? '' : 's'} connected`
                        : 'Not connected yet'}
                    </p>
                    <Button
                      onClick={() => handleConnect(platform)}
                      disabled={connecting === platform || isLoading}
                      className={
                        isConnected
                          ? 'bg-primary/10 text-primary border border-primary hover:bg-primary/20'
                          : 'bg-primary hover:bg-primary/90 text-primary-foreground'
                      }
                    >
                      {connecting === platform
                        ? 'Connecting...'
                        : isConnected
                          ? 'Add another account'
                          : 'Connect'}
                    </Button>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Connected Accounts */}
          <div>
            <h2 className="text-xl font-bold text-foreground mb-4">
              Connected Accounts
            </h2>
            {sortedAccounts.length > 0 ? (
              <div className="space-y-4">
                {sortedAccounts.map((account) => {
                  const Icon = platformMeta[account.platform]?.icon;
                  return (
                    <div
                      key={account.id}
                      className="bg-card border border-border rounded-lg p-6 flex items-center justify-between"
                    >
                      <div className="flex items-center gap-4">
                        <div
                          className="w-12 h-12 rounded-lg flex items-center justify-center shrink-0"
                          style={{
                            background: Icon
                              ? platformMeta[account.platform]?.bg
                              : undefined,
                          }}
                        >
                          {Icon && <Icon className="w-5 h-5 text-white" />}
                        </div>
                        <div>
                          <h3 className="font-semibold text-foreground">
                            {account.accountName}
                          </h3>
                          <p className="text-sm text-muted-foreground capitalize">
                            {platformMeta[account.platform]?.label ?? account.platform}
                          </p>
                          <p className="text-xs text-green-500 mt-1">✓ Connected</p>
                        </div>
                      </div>
                      <Button
                        onClick={() => handleDisconnect(account.id)}
                        variant="ghost"
                        size="sm"
                        className="text-destructive hover:bg-destructive/10"
                      >
                        Disconnect
                      </Button>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="bg-card border border-border rounded-lg p-8 text-center">
                <p className="text-muted-foreground mb-4">
                  No accounts connected yet. Connect a platform above to get started.
                </p>
              </div>
            )}
          </div>

          {/* Info Section */}
          <div className="mt-8 bg-card border border-border rounded-lg p-6">
            <h3 className="font-semibold text-foreground mb-4">Why Connect Accounts?</h3>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li>✓ Publish to multiple platforms at once</li>
              <li>✓ Track engagement across all accounts</li>
              <li>✓ Schedule posts in advance</li>
              <li>✓ Centralize your social media management</li>
            </ul>
          </div>
        </main>

      </AppShell>

      {/* ===== Bluesky connect modal ===== */}
      {showBlueskyForm && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="bluesky-modal-title"
        >
          <div
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            onClick={() => !savingBluesky && closeBlueskyModal()}
          />

          <div className="relative w-full max-w-md bg-card border border-border rounded-2xl shadow-2xl overflow-hidden max-h-[90vh] overflow-y-auto">
            {/* Header */}
            <div className="flex items-start justify-between gap-4 px-6 pt-6 pb-5 border-b border-border">
              <div className="flex items-center gap-3">
                <div
                  className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0"
                  style={{ background: platformMeta.bluesky.bg }}
                >
                  <BlueskyIcon className="w-6 h-6" />
                </div>
                <div>
                  <h3
                    id="bluesky-modal-title"
                    className="text-lg font-semibold text-foreground leading-tight"
                  >
                    Connect Bluesky
                  </h3>
                  <p className="text-sm text-muted-foreground mt-0.5">
                    Link your account to publish posts
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={closeBlueskyModal}
                disabled={savingBluesky}
                aria-label="Close"
                className="w-8 h-8 flex items-center justify-center rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors shrink-0 disabled:opacity-50"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!savingBluesky) handleSaveBluesky();
              }}
            >
              <div className="px-6 py-5 space-y-4">
                {bskyError && (
                  <div className="flex items-start gap-2.5 p-3 bg-destructive/10 border border-destructive/30 rounded-lg">
                    <AlertCircle className="w-4 h-4 text-destructive mt-0.5 shrink-0" />
                    <p className="text-sm text-destructive">{bskyError}</p>
                  </div>
                )}

                {/* Handle */}
                <div>
                  <label
                    htmlFor="bsky-handle"
                    className="text-sm font-medium text-foreground mb-1.5 block"
                  >
                    Handle
                  </label>
                  <div className="flex items-center border border-border bg-background rounded-lg focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/20 transition-all">
                    <span className="pl-3.5 pr-1 text-sm text-muted-foreground select-none">@</span>
                    <input
                      id="bsky-handle"
                      type="text"
                      autoFocus
                      autoComplete="off"
                      autoCapitalize="none"
                      spellCheck={false}
                      value={bskyHandle}
                      onChange={(e) => setBskyHandle(e.target.value)}
                      placeholder="yourname.bsky.social"
                      disabled={savingBluesky}
                      className="flex-1 min-w-0 text-sm py-2.5 pr-3.5 bg-transparent outline-none text-foreground placeholder:text-muted-foreground/60 disabled:opacity-60"
                    />
                  </div>
                  <p className="text-xs text-muted-foreground mt-1.5">
                    Your Bluesky username, shown under your name on your profile.
                  </p>
                </div>

                {/* App password */}
                <div>
                  <label
                    htmlFor="bsky-app-password"
                    className="text-sm font-medium text-foreground mb-1.5 block"
                  >
                    App password
                  </label>
                  <div className="flex items-center border border-border bg-background rounded-lg focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/20 transition-all">
                    <input
                      id="bsky-app-password"
                      type={showBskyPassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      spellCheck={false}
                      value={bskyAppPassword}
                      onChange={(e) => setBskyAppPassword(e.target.value)}
                      placeholder="xxxx-xxxx-xxxx-xxxx"
                      disabled={savingBluesky}
                      className="flex-1 min-w-0 text-sm px-3.5 py-2.5 bg-transparent outline-none text-foreground placeholder:text-muted-foreground/60 font-mono disabled:opacity-60"
                    />
                    <button
                      type="button"
                      onClick={() => setShowBskyPassword((v) => !v)}
                      aria-label={showBskyPassword ? 'Hide app password' : 'Show app password'}
                      className="w-9 h-9 mr-1 flex items-center justify-center rounded-md text-muted-foreground hover:text-foreground hover:bg-muted transition-colors shrink-0"
                    >
                      {showBskyPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                {/* How to get an app password */}
                <div className="rounded-lg border border-border bg-muted/30 p-3.5">
                  <p className="text-xs font-medium text-foreground mb-2">
                    Don&apos;t have an app password?
                  </p>
                  <ol className="text-xs text-muted-foreground space-y-1 list-decimal list-inside">
                    <li>Open Bluesky → Settings → Privacy and Security</li>
                    <li>Tap App Passwords → Add App Password</li>
                    <li>Copy the generated password and paste it above</li>
                  </ol>
                  <a
                    href="https://bsky.app/settings/app-passwords"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline mt-2.5"
                  >
                    Open app password settings
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>

                {/* Security note */}
                <div className="flex items-start gap-2 text-xs text-muted-foreground">
                  <ShieldCheck className="w-4 h-4 text-green-500 shrink-0 mt-0.5" />
                  <p>
                    Use an app password, never your main Bluesky password. You can revoke it
                    anytime from your Bluesky settings.
                  </p>
                </div>
              </div>

              {/* Footer */}
              <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-border bg-muted/20">
                <Button
                  type="button"
                  variant="ghost"
                  onClick={closeBlueskyModal}
                  disabled={savingBluesky}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={savingBluesky || !bskyHandle.trim() || !bskyAppPassword.trim()}
                  className="bg-primary hover:bg-primary/90 text-primary-foreground gap-2 min-w-[140px]"
                >
                  {savingBluesky ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      Connecting...
                    </>
                  ) : (
                    'Connect Bluesky'
                  )}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ===== Dev.to connect modal ===== */}
      <ConnectAccountModal
        open={showDevtoForm}
        onClose={closeDevtoModal}
        onSubmit={handleSaveDevto}
        saving={savingDevto}
        error={devtoError}
        title="Connect Dev.to"
        subtitle="Publish articles to your Dev.to profile"
        icon={<DevtoIcon className="w-7 h-7 text-white" />}
        iconBg={platformMeta.devto.bg}
        fields={[
          {
            id: 'devto-api-key',
            label: 'API key',
            value: devtoKey,
            onChange: setDevtoKey,
            placeholder: 'Paste your Dev.to API key',
            secret: true,
            mono: true,
            autoFocus: true,
            helper: 'The first line of each post becomes the article title.',
          },
        ]}
        stepsTitle="Don't have an API key?"
        steps={[
          'Open Dev.to → Settings → Extensions',
          'Scroll to "DEV Community API Keys"',
          'Add a description and click Generate API Key, then paste it above',
        ]}
        helpLink={{
          href: 'https://dev.to/settings/extensions',
          label: 'Open Dev.to extensions settings',
        }}
        securityNote="This key can publish on your behalf. You can revoke it anytime from the same Dev.to settings page."
        submitLabel="Connect Dev.to"
      />

      {/* ===== Mastodon connect modal ===== */}
      <ConnectAccountModal
        open={showMastodonForm}
        onClose={closeMastodonModal}
        onSubmit={handleSaveMastodon}
        saving={savingMasto}
        error={mastoError}
        title="Connect Mastodon"
        subtitle="Post to your Mastodon account"
        icon={<MastodonIcon className="w-7 h-7 text-white" />}
        iconBg={platformMeta.mastodon.bg}
        fields={[
          {
            id: 'mastodon-server',
            label: 'Server',
            value: mastoServer,
            onChange: setMastoServer,
            placeholder: 'mastodon.social',
            prefix: 'https://',
            autoFocus: true,
            helper: 'The server where your account lives. Domain only.',
          },
          {
            id: 'mastodon-token',
            label: 'Access token',
            value: mastoToken,
            onChange: setMastoToken,
            placeholder: 'Paste your access token',
            secret: true,
            mono: true,
          },
        ]}
        stepsTitle="How to get an access token"
        steps={[
          'Open Preferences → Development → New application',
          'Untick the default scopes, then tick only read:accounts, write:statuses and write:media',
          'Submit, open the app, and copy "Your access token"',
        ]}
        securityNote="Use a token with only the three scopes above. You can delete the app anytime from Development settings to revoke access."
        submitLabel="Connect Mastodon"
      />

      {/* ===== Hashnode connect modal ===== */}
      <ConnectAccountModal
        open={showHashnodeForm}
        onClose={closeHashnodeModal}
        onSubmit={handleSaveHashnode}
        saving={savingHashnode}
        error={hashnodeError}
        title="Connect Hashnode"
        subtitle="Publish articles to your Hashnode blog"
        icon={<HashnodeIcon className="w-7 h-7 text-white" />}
        iconBg={platformMeta.hashnode.bg}
        fields={[
          {
            id: 'hashnode-token',
            label: 'Personal access token',
            value: hashnodeToken,
            onChange: setHashnodeToken,
            placeholder: 'Paste your Hashnode token',
            secret: true,
            mono: true,
            autoFocus: true,
            helper: 'Every blog on your account is added. The first line of each post becomes the article title.',
          },
        ]}
        stepsTitle="How to get a token"
        steps={[
          'Open Hashnode → Account settings → Developer',
          'Click Generate New Token and copy it',
          'Note: the Hashnode API needs a Pro plan on each blog (blog dashboard → Billing)',
        ]}
        helpLink={{
          href: 'https://hashnode.com/settings/developer',
          label: 'Open Hashnode developer settings',
        }}
        securityNote="This token can publish on your behalf. You can revoke it anytime from the same Hashnode settings page."
        submitLabel="Connect Hashnode"
      />

      {/* ===== Google Chat connect modal ===== */}
      <ConnectAccountModal
        open={showChatForm}
        onClose={closeChatModal}
        onSubmit={handleSaveChatWebhook}
        saving={savingChat}
        error={chatError}
        title="Connect Google Chat"
        subtitle="Send posts to a Google Chat space"
        icon={<MessageCircleMore className="w-7 h-7 text-white" />}
        iconBg={platformMeta.google_chat.bg}
        fields={[
          {
            id: 'chat-label',
            label: 'Space label',
            value: chatLabel,
            onChange: setChatLabel,
            placeholder: 'e.g. Anthem Small Projects',
            autoFocus: true,
            helper: 'A name to help you recognise this space.',
          },
          {
            id: 'chat-webhook-url',
            label: 'Webhook URL',
            value: chatWebhookUrl,
            onChange: setChatWebhookUrl,
            placeholder: 'https://chat.googleapis.com/v1/spaces/...',
            secret: true,
            mono: true,
          },
        ]}
        stepsTitle="How to get a webhook URL"
        steps={[
          'Open your Google Chat space',
          'Click the space name → Apps & integrations → Add webhooks',
          'Give it a name, save, then copy the generated webhook URL and paste it above',
        ]}
        securityNote="Anyone with this URL can post to your space. Keep it private; you can delete the webhook anytime from the same menu."
        submitLabel="Save Space"
      />
    </div>
  );
}