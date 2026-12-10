'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import {
  X,
  Eye,
  EyeOff,
  ShieldCheck,
  ExternalLink,
  Loader2,
  AlertCircle,
} from 'lucide-react';
import { Button } from '@/components/ui/button';

export interface ConnectModalField {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  helper?: string;
  /** Renders as a password input with a show/hide button */
  secret?: boolean;
  mono?: boolean;
  autoFocus?: boolean;
  /** Small fixed text before the input, e.g. "https://" */
  prefix?: string;
}

interface ConnectAccountModalProps {
  open: boolean;
  onClose: () => void;
  onSubmit: () => void;
  saving: boolean;
  error: string;
  title: string;
  subtitle: string;
  icon: ReactNode;
  iconBg: string;
  fields: ConnectModalField[];
  stepsTitle: string;
  steps: string[];
  helpLink?: { href: string; label: string };
  securityNote: string;
  submitLabel: string;
}

export function ConnectAccountModal({
  open,
  onClose,
  onSubmit,
  saving,
  error,
  title,
  subtitle,
  icon,
  iconBg,
  fields,
  stepsTitle,
  steps,
  helpLink,
  securityNote,
  submitLabel,
}: ConnectAccountModalProps) {
  const [revealed, setRevealed] = useState<Record<string, boolean>>({});
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  // Close on Escape and lock background scroll while the popup is open.
  // Escape is ignored while a request is running so it can't be interrupted.
  useEffect(() => {
    if (!open) {
      setRevealed({});
      return;
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !saving) onCloseRef.current();
    };
    document.addEventListener('keydown', onKeyDown);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = prevOverflow;
    };
  }, [open, saving]);

  if (!open) return null;

  const canSubmit = fields.every((f) => f.value.trim().length > 0);
  const titleId = `connect-modal-${title.replace(/\W+/g, '-').toLowerCase()}`;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
    >
      <div
        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
        onClick={() => !saving && onClose()}
      />

      <div className="relative w-full max-w-md bg-card border border-border rounded-2xl shadow-2xl overflow-hidden max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 px-6 pt-6 pb-5 border-b border-border">
          <div className="flex items-center gap-3">
            <div
              className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0"
              style={{ background: iconBg }}
            >
              {icon}
            </div>
            <div>
              <h3 id={titleId} className="text-lg font-semibold text-foreground leading-tight">
                {title}
              </h3>
              <p className="text-sm text-muted-foreground mt-0.5">{subtitle}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            aria-label="Close"
            className="w-8 h-8 flex items-center justify-center rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors shrink-0 disabled:opacity-50"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!saving && canSubmit) onSubmit();
          }}
        >
          <div className="px-6 py-5 space-y-4">
            {error && (
              <div className="flex items-start gap-2.5 p-3 bg-destructive/10 border border-destructive/30 rounded-lg">
                <AlertCircle className="w-4 h-4 text-destructive mt-0.5 shrink-0" />
                <p className="text-sm text-destructive">{error}</p>
              </div>
            )}

            {fields.map((field) => {
              const isHidden = field.secret && !revealed[field.id];
              return (
                <div key={field.id}>
                  <label
                    htmlFor={field.id}
                    className="text-sm font-medium text-foreground mb-1.5 block"
                  >
                    {field.label}
                  </label>
                  <div className="flex items-center border border-border bg-background rounded-lg focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/20 transition-all">
                    {field.prefix && (
                      <span className="pl-3.5 pr-1 text-sm text-muted-foreground select-none">
                        {field.prefix}
                      </span>
                    )}
                    <input
                      id={field.id}
                      type={isHidden ? 'password' : 'text'}
                      autoFocus={field.autoFocus}
                      autoComplete={field.secret ? 'new-password' : 'off'}
                      autoCapitalize="none"
                      spellCheck={false}
                      value={field.value}
                      onChange={(e) => field.onChange(e.target.value)}
                      placeholder={field.placeholder}
                      disabled={saving}
                      className={`flex-1 min-w-0 text-sm py-2.5 bg-transparent outline-none text-foreground placeholder:text-muted-foreground/60 disabled:opacity-60 ${
                        field.prefix ? 'pr-3.5' : 'px-3.5'
                      } ${field.mono ? 'font-mono' : ''}`}
                    />
                    {field.secret && (
                      <button
                        type="button"
                        onClick={() =>
                          setRevealed((prev) => ({ ...prev, [field.id]: !prev[field.id] }))
                        }
                        aria-label={revealed[field.id] ? `Hide ${field.label}` : `Show ${field.label}`}
                        className="w-9 h-9 mr-1 flex items-center justify-center rounded-md text-muted-foreground hover:text-foreground hover:bg-muted transition-colors shrink-0"
                      >
                        {revealed[field.id] ? (
                          <EyeOff className="w-4 h-4" />
                        ) : (
                          <Eye className="w-4 h-4" />
                        )}
                      </button>
                    )}
                  </div>
                  {field.helper && (
                    <p className="text-xs text-muted-foreground mt-1.5">{field.helper}</p>
                  )}
                </div>
              );
            })}

            {/* How to get the key */}
            <div className="rounded-lg border border-border bg-muted/30 p-3.5">
              <p className="text-xs font-medium text-foreground mb-2">{stepsTitle}</p>
              <ol className="text-xs text-muted-foreground space-y-1 list-decimal list-inside">
                {steps.map((step) => (
                  <li key={step}>{step}</li>
                ))}
              </ol>
              {helpLink && (
                <a
                  href={helpLink.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline mt-2.5"
                >
                  {helpLink.label}
                  <ExternalLink className="w-3 h-3" />
                </a>
              )}
            </div>

            {/* Security note */}
            <div className="flex items-start gap-2 text-xs text-muted-foreground">
              <ShieldCheck className="w-4 h-4 text-green-500 shrink-0 mt-0.5" />
              <p>{securityNote}</p>
            </div>
          </div>

          {/* Footer */}
          <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-border bg-muted/20">
            <Button type="button" variant="ghost" onClick={onClose} disabled={saving}>
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={saving || !canSubmit}
              className="bg-primary hover:bg-primary/90 text-primary-foreground gap-2 min-w-[140px]"
            >
              {saving ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Connecting...
                </>
              ) : (
                submitLabel
              )}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}