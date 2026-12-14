'use client';

import { useEffect, useState, type ComponentType } from 'react';
import { useRouter } from 'next/navigation';
import { AtSign, MessageCircleMore, Plus, Unplug } from 'lucide-react';
import { useAuth } from '@/store/AuthContext';
import { useAccounts } from '@/store/AccountsContext';
import { AppShell } from '@/components/layout/AppShell';
import { SocialAccount } from '@/types';
import { LinkedinIcon, InstagramIcon, FacebookIcon } from '@/components/features/SocialIcons';
import { GoogleBusinessIcon } from '@/components/features/GoogleBusinessIcon';
import { DevtoIcon } from '@/components/features/DevtoIcon';
import { MastodonIcon } from '@/components/features/MastodonIcon';
import { BlueskyIcon } from '@/components/features/BlueskyIcon';
import { HashnodeIcon } from '@/components/features/HashnodeIcon';
import { ConnectAccountModal } from '@/components/features/ConnectAccountModal';

type Platform =
  | 'facebook' | 'instagram' | 'linkedin' | 'threads' | 'bluesky'
  | 'mastodon' | 'devto' | 'hashnode' | 'google_business' | 'google_chat';

type FormPlatform = 'bluesky' | 'mastodon' | 'devto' | 'hashnode' | 'google_chat';

type PlatformIcon = ComponentType<{ className?: string }>;

const platformMeta: Record<Platform, { label: string; icon: PlatformIcon; bg: string }> = {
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

type Field = {
  key: string;
  label: string;
  placeholder: string;
  secret?: boolean;
  mono?: boolean;
  prefix?: string;
  helper?: string;
  optional?: boolean;
};

type FormConfig = {
  endpoint: string;
  title: string;
  subtitle: string;
  submitLabel: string;
  securityNote: string;
  stepsTitle: string;
  steps: string[];
  helpLink?: { href: string; label: string };
  defaults?: Record<string, string>;
  fields: Field[];
  missing: string;
  body: (v: Record<string, string>, userId: string) => object;
  done: (data: any) => string;
};

const FORMS: Record<FormPlatform, FormConfig> = {
  bluesky: {
    endpoint: '/api/accounts/bluesky',
    title: 'Connect Bluesky',
    subtitle: 'Link your account to publish posts',
    submitLabel: 'Connect Bluesky',
    securityNote: 'Use an app password, never your main Bluesky password. You can revoke it anytime.',
    stepsTitle: "Don't have an app password?",
    steps: [
      'Open Bluesky → Settings → Privacy and Security',
      'Tap App Passwords → Add App Password',
      'Copy the generated password and paste it above',
    ],
    helpLink: { href: 'https://bsky.app/settings/app-passwords', label: 'Open app password settings' },
    fields: [
      { key: 'handle', label: 'Handle', placeholder: 'yourname.bsky.social', prefix: '@' },
      { key: 'appPassword', label: 'App password', placeholder: 'xxxx-xxxx-xxxx-xxxx', secret: true, mono: true },
    ],
    missing: 'Please enter your Bluesky handle and app password',
    body: (v) => {
      // "@name", "name" or "name.bsky.social": bare names get the default domain
      let identifier = v.handle.trim().replace(/^@/, '');
      if (!identifier.includes('.') && !identifier.includes('@')) identifier += '.bsky.social';
      return { identifier, appPassword: v.appPassword.trim() };
    },
    done: (d) => `Bluesky account @${d.handle} connected successfully`,
  },
  mastodon: {
    endpoint: '/api/accounts/mastodon',
    title: 'Connect Mastodon',
    subtitle: 'Post to your Mastodon account',
    submitLabel: 'Connect Mastodon',
    securityNote: 'Use a token with only these three scopes. Delete the app anytime to revoke access.',
    stepsTitle: 'How to get an access token',
    steps: [
      'Open Preferences → Development → New application',
      'Untick the default scopes, then tick only read:accounts, write:statuses and write:media',
      'Submit, open the app, and copy "Your access token"',
    ],
    defaults: { server: 'mastodon.social' },
    fields: [
      { key: 'server', label: 'Server', placeholder: 'mastodon.social', prefix: 'https://', helper: 'Domain only.' },
      { key: 'token', label: 'Access token', placeholder: 'Paste your access token', secret: true, mono: true },
    ],
    missing: 'Please enter your server and access token',
    body: (v) => ({ server: v.server.trim(), accessToken: v.token.trim() }),
    done: (d) => `Mastodon account ${d.handle} connected successfully`,
  },
  devto: {
    endpoint: '/api/accounts/devto',
    title: 'Connect Dev.to',
    subtitle: 'Publish articles to your Dev.to profile',
    submitLabel: 'Connect Dev.to',
    securityNote: 'This key can publish on your behalf. You can revoke it anytime from Dev.to settings.',
    stepsTitle: "Don't have an API key?",
    steps: [
      'Open Dev.to → Settings → Extensions',
      'Scroll to "DEV Community API Keys"',
      'Add a description and click Generate API Key, then paste it above',
    ],
    helpLink: { href: 'https://dev.to/settings/extensions', label: 'Open Dev.to extensions settings' },
    fields: [
      { key: 'apiKey', label: 'API key', placeholder: 'Paste your Dev.to API key', secret: true, mono: true, helper: 'The first line of each post becomes the article title.' },
    ],
    missing: 'Please paste your Dev.to API key',
    body: (v) => ({ apiKey: v.apiKey.trim() }),
    done: (d) => `Dev.to account @${d.handle} connected successfully`,
  },
  hashnode: {
    endpoint: '/api/accounts/hashnode',
    title: 'Connect Hashnode',
    subtitle: 'Publish articles to your Hashnode blog',
    submitLabel: 'Connect Hashnode',
    securityNote: 'This token can publish on your behalf. You can revoke it anytime from Hashnode settings.',
    stepsTitle: 'How to get a token',
    steps: [
      'Open Hashnode → Account settings → Developer',
      'Click Generate New Token and copy it',
      'Note: the Hashnode API needs a Pro plan on each blog (blog dashboard → Billing)',
    ],
    helpLink: { href: 'https://hashnode.com/settings/developer', label: 'Open Hashnode developer settings' },
    fields: [
      { key: 'token', label: 'Personal access token', placeholder: 'Paste your Hashnode token', secret: true, mono: true, helper: 'Every blog on your account is added. The first line of each post becomes the article title.' },
    ],
    missing: 'Please paste your Hashnode Personal Access Token',
    body: (v) => ({ token: v.token.trim() }),
    done: (d) => `Hashnode connected: ${d.count} blog${d.count === 1 ? '' : 's'} added for @${d.handle}`,
  },
  google_chat: {
    endpoint: '/api/accounts/google-chat',
    title: 'Connect Google Chat',
    subtitle: 'Send posts to a Google Chat space',
    submitLabel: 'Save Space',
    securityNote: 'Anyone with this URL can post to your space. Keep it private.',
    stepsTitle: 'How to get a webhook URL',
    steps: [
      'Open your Google Chat space',
      'Click the space name → Apps & integrations → Add webhooks',
      'Give it a name, save, then copy the webhook URL and paste it above',
    ],
    fields: [
      { key: 'label', label: 'Space label', placeholder: 'e.g. Anthem Small Projects', helper: 'A name to help you recognise this space.', optional: true },
      { key: 'webhookUrl', label: 'Webhook URL', placeholder: 'https://chat.googleapis.com/v1/spaces/...', secret: true, mono: true },
    ],
    missing: 'Please paste the Google Chat webhook URL',
    body: (v, userId) => ({ userId, label: v.label ?? '', webhookUrl: v.webhookUrl.trim() }),
    done: () => 'Google Chat space connected successfully',
  },
};

const getConnectedTime = (account: SocialAccount): number => {
  const raw = account as unknown as Record<string, unknown>;
  const value = raw.createdAt ?? raw.connectedAt ?? raw.created_at;
  const time = value ? new Date(value as string).getTime() : 0;
  return Number.isNaN(time) ? 0 : time;
};

export default function AccountsPage() {
  const router = useRouter();
  const { user, isAuthenticated, isLoading: authLoading } = useAuth();
  const { accounts, loadAccounts, disconnectAccount, isLoading } = useAccounts();

  const [connecting, setConnecting] = useState<Platform | null>(null);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // One popup at a time, shared by all non-OAuth platforms
  const [form, setForm] = useState<FormPlatform | null>(null);
  const [values, setValues] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');

  useEffect(() => {
    if (!authLoading && !isAuthenticated) router.push('/login');
  }, [isAuthenticated, authLoading, router]);

  useEffect(() => {
    if (user) loadAccounts(user.id);
  }, [user, loadAccounts]);

  const closeForm = () => {
    setForm(null);
    setValues({});
    setFormError('');
  };

  const flashSuccess = (message: string) => {
    setSuccess(message);
    setTimeout(() => setSuccess(''), 4000);
  };

  const handleConnect = (platform: Platform) => {
    setError('');
    setSuccess('');

    if (platform in FORMS) {
      const key = platform as FormPlatform;
      setValues(FORMS[key].defaults ?? {});
      setFormError('');
      setForm(key);
      return;
    }

    // OAuth platforms: the callback adds each new account as its own row
    setConnecting(platform);
    window.location.href = `/api/auth/${platform.replace('_', '-')}`;
  };

  const handleSubmit = async () => {
    if (!user || !form || saving) return;
    const config = FORMS[form];

    if (config.fields.some((f) => !f.optional && !values[f.key]?.trim())) {
      setFormError(config.missing);
      return;
    }

    try {
      setSaving(true);
      setFormError('');
      const res = await fetch(config.endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(config.body(values, user.id)),
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error || 'Failed to connect');

      closeForm();
      flashSuccess(config.done(data));
      if (data.warning) setError(data.warning);
      await loadAccounts(user.id);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Failed to connect');
    } finally {
      setSaving(false);
    }
  };

  const handleDisconnect = async (accountId: string) => {
    if (!confirm('Are you sure you want to disconnect this account?')) return;
    setError('');
    setSuccess('');
    try {
      await disconnectAccount(accountId);
      flashSuccess('Account disconnected successfully');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to disconnect account');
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

  const counts = accounts.reduce<Record<string, number>>((acc, a) => {
    acc[a.platform] = (acc[a.platform] ?? 0) + 1;
    return acc;
  }, {});
  const sortedAccounts = [...accounts].sort((a, b) => getConnectedTime(b) - getConnectedTime(a));

  const config = form ? FORMS[form] : null;
  const FormIcon = form ? platformMeta[form].icon : null;

  return (
    <div className="min-h-screen bg-background">
      <AppShell>
        <main className="mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
          <div>
            <h1 className="text-2xl font-bold text-foreground">Social Accounts</h1>
            <p className="text-sm text-muted-foreground">
              Publish and schedule from your connected accounts
            </p>
          </div>

          {error && (
            <p role="alert" className="px-4 py-2.5 text-sm text-destructive bg-destructive/10 border border-destructive/30 rounded-lg">
              {error}
            </p>
          )}
          {success && (
            <p role="status" className="px-4 py-2.5 text-sm text-green-500 bg-green-500/10 border border-green-500/30 rounded-lg">
              {success}
            </p>
          )}

          {/* Connected accounts */}
          <section>
            <h2 className="text-base font-semibold text-foreground mb-3">
              Connected accounts
              <span className="ml-2 text-sm font-normal text-muted-foreground">{accounts.length}</span>
            </h2>

            {sortedAccounts.length > 0 ? (
              <ul className="grid gap-2 grid-cols-[repeat(auto-fill,minmax(min(100%,240px),1fr))]">
                {sortedAccounts.map((account) => {
                  const meta = platformMeta[account.platform as Platform];
                  const Icon = meta?.icon;
                  return (
                    <li
                      key={account.id}
                      className="flex items-center gap-3 px-3 py-2.5 bg-card border border-border rounded-lg"
                    >
                      <div
                        className="relative w-9 h-9 rounded-lg flex items-center justify-center shrink-0 bg-muted"
                        style={{ background: meta?.bg }}
                      >
                        {Icon && <Icon className="w-4 h-4 text-white" />}
                        <span className="absolute -right-0.5 -bottom-0.5 w-2.5 h-2.5 rounded-full bg-green-500 ring-2 ring-card" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium text-foreground truncate" title={account.accountName}>
                          {account.accountName}
                        </p>
                        <p className="text-xs text-muted-foreground truncate">
                          {meta?.label ?? account.platform}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDisconnect(account.id)}
                        aria-label={`Disconnect ${account.accountName}`}
                        title="Disconnect"
                        className="w-8 h-8 shrink-0 flex items-center justify-center rounded-md text-muted-foreground hover:text-destructive hover:bg-destructive/10 focus-visible:outline-2 focus-visible:outline-primary transition-colors"
                      >
                        <Unplug className="w-4 h-4" />
                      </button>
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="px-4 py-3 text-sm text-muted-foreground border border-dashed border-border rounded-lg">
                {isLoading ? 'Loading accounts...' : 'No accounts yet. Pick a platform below to connect one.'}
              </p>
            )}
          </section>

          {/* Add account */}
          <section>
            <h2 className="text-base font-semibold text-foreground mb-3">Add account</h2>
            <div className="grid gap-2 grid-cols-[repeat(auto-fill,minmax(96px,1fr))]">
              {(Object.keys(platformMeta) as Platform[]).map((platform) => {
                const { label, icon: Icon, bg } = platformMeta[platform];
                const count = counts[platform] ?? 0;
                return (
                  <button
                    key={platform}
                    type="button"
                    onClick={() => handleConnect(platform)}
                    disabled={connecting === platform || isLoading}
                    aria-label={`Connect ${label}${count ? `, ${count} connected` : ''}`}
                    className="relative flex flex-col items-center gap-2 px-2 py-3 bg-card border border-border rounded-lg hover:border-primary focus-visible:outline-2 focus-visible:outline-primary transition-colors disabled:opacity-50"
                  >
                    {count > 0 && (
                      <span className="absolute top-1.5 right-1.5 min-w-5 h-5 px-1 flex items-center justify-center rounded-full bg-primary/10 text-primary text-xs font-medium">
                        {count}
                      </span>
                    )}
                    <span className="relative w-10 h-10 rounded-lg flex items-center justify-center" style={{ background: bg }}>
                      <Icon className="w-5 h-5 text-white" />
                      <span className="absolute -right-1 -bottom-1 w-4 h-4 flex items-center justify-center rounded-full bg-primary text-primary-foreground">
                        <Plus className="w-3 h-3" />
                      </span>
                    </span>
                    <span className="text-xs font-medium text-foreground text-center leading-tight">
                      {connecting === platform ? 'Connecting...' : label}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>
        </main>
      </AppShell>

      {form && config && FormIcon && (
        <ConnectAccountModal
          key={form}
          open
          onClose={closeForm}
          onSubmit={handleSubmit}
          saving={saving}
          error={formError}
          title={config.title}
          subtitle={config.subtitle}
          icon={<FormIcon className="w-7 h-7 text-white" />}
          iconBg={platformMeta[form].bg}
          fields={config.fields.map((f, i) => ({
            id: `${form}-${f.key}`,
            label: f.label,
            placeholder: f.placeholder,
            secret: f.secret,
            mono: f.mono,
            prefix: f.prefix,
            helper: f.helper,
            autoFocus: i === 0,
            value: values[f.key] ?? '',
            onChange: (value: string) => setValues((v) => ({ ...v, [f.key]: value })),
          }))}
          stepsTitle={config.stepsTitle}
          steps={config.steps}
          helpLink={config.helpLink}
          securityNote={config.securityNote}
          submitLabel={config.submitLabel}
        />
      )}
    </div>
  );
}