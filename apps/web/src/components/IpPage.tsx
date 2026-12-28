'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import { Globe2, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { IpReport } from '@/components/ip/IpReport';
import { Input } from '@/components/ui/input';
import { useMessages, useLocale } from '@/lib/i18n';
import { localePath } from '@/lib/locales';
import { interpolate } from '@/lib/messages';
import en from '@/messages/en/ip.json';
import { trackEvent } from '@/lib/analytics';
import { IpPartnerRecommendations } from '@/components/partners/PartnerCards';
import { PartnerTrackingProvider } from '@/components/partners/PartnerTracking';
import { IpBatchWorkspace } from '@/components/ip/IpBatchWorkspace';
import { ApiError, fetchJson } from '@/lib/api-client';
import { assessIpResult } from '@/lib/ip-result';
import {
  IpInputError,
  isValidIpLiteral,
  lookupPublicIp,
  publicIpLookupErrorMessage,
  type PublicIpLookupResult,
} from '@/lib/public-ip-lookup';

export function IpPage() {
  const t = useMessages('ip', en);
  const { locale, format } = useLocale();
  const [interactive, setInteractive] = useState(false);
  const [ip, setIp] = useState('');
  const [result, setResult] = useState<PublicIpLookupResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [invalid, setInvalid] = useState(false);
  const [pendingIp, setPendingIp] = useState('');
  const loading = Boolean(pendingIp);
  const [detectionStatus, setDetectionStatus] = useState<
    'idle' | 'detecting' | 'failed' | 'filled'
  >('idle');
  const detecting = detectionStatus === 'detecting';
  const [shareUrl, setShareUrl] = useState('');
  const [checkedAt, setCheckedAt] = useState('');
  const request = useRef<AbortController | null>(null);
  const detection = useRef<AbortController | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const batchRef = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    // A document link to #batch must reveal the collapsed workspace.
    const details = batchRef.current;
    if (window.location.hash !== '#batch' || !details || details.open) return;
    details.open = true;
    // Jump instantly, as the checker does for its deep links: in WebKit a
    // smooth scroll started here left the page at the footer.
    document.getElementById('batch')?.scrollIntoView({ behavior: 'instant' });
  }, []);

  async function detectIp() {
    detection.current?.abort();
    const controller = new AbortController();
    detection.current = controller;
    setDetectionStatus('detecting');
    setInvalid(false);
    setError(null);
    try {
      const response = await fetchJson<{ ip?: string }>('/my-ip', {
        signal: controller.signal,
        timeoutMs: 8000,
      });
      if (controller.signal.aborted) return;
      if (typeof response?.ip !== 'string' || !isValidIpLiteral(response.ip))
        throw new Error('No address');
      setIp(response.ip);
      setDetectionStatus('filled');
    } catch {
      if (!controller.signal.aborted) setDetectionStatus('failed');
    }
  }

  // Cancelling the fill also prevents a late response from replacing edits.
  function edit(value: string) {
    detection.current?.abort();
    setDetectionStatus('idle');
    setIp(value);
    setInvalid(false);
    setError(null);
  }

  const performLookup = useCallback(
    async (raw: string) => {
      request.current?.abort();
      const controller = new AbortController();
      request.current = controller;
      detection.current?.abort();
      setDetectionStatus('idle');
      setError(null);
      setInvalid(false);
      setResult(null);
      setPendingIp('');
      const target = raw.trim();
      setIp(target);
      if (!isValidIpLiteral(target)) {
        setInvalid(true);
        setError(target ? t.invalid : t.empty);
        inputRef.current?.focus();
        return;
      }
      setPendingIp(target);
      try {
        const next = await lookupPublicIp(target, controller.signal);
        if (controller.signal.aborted) return;
        setResult(next);
        setCheckedAt(new Date().toLocaleTimeString(format));
        // Only the address belongs in a share link, never existing query data.
        const share = new URL(localePath(locale, 'ip'), window.location.origin);
        share.searchParams.set('q', target);
        window.history.replaceState(
          null,
          '',
          share.pathname + share.search + window.location.hash
        );
        setShareUrl(share.href);
        trackEvent('tool_run', {
          tool: 'ip_lookup',
          surface: 'ip',
          outcome: 'success',
          status: '200',
        });
      } catch (cause) {
        if (controller.signal.aborted) return;
        setInvalid(
          cause instanceof IpInputError ||
            (cause instanceof ApiError && cause.status === 400)
        );
        setError(publicIpLookupErrorMessage(cause, t.errors, format));
        trackEvent('tool_run', {
          tool: 'ip_lookup',
          surface: 'ip',
          outcome: 'error',
          status: String(cause instanceof ApiError ? cause.status : 0),
        });
      } finally {
        if (!controller.signal.aborted) setPendingIp('');
      }
    },
    [t, locale, format]
  );

  useEffect(() => {
    const shared = new URLSearchParams(window.location.search).get('q')?.trim();
    setInteractive(true);
    if (shared) void performLookup(shared);
    return () => {
      request.current?.abort();
      detection.current?.abort();
    };
  }, [performLookup]);

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!loading) void performLookup(ip);
  };
  const preset = (value: string) => {
    edit(value);
    inputRef.current?.focus();
  };
  const assessment = result ? assessIpResult(result, t) : null;
  return (
    <PartnerTrackingProvider>
      <div className="container mx-auto max-w-6xl space-y-6 px-4 py-7 [overflow-wrap:anywhere] md:px-8 md:py-10">
        <header className="max-w-3xl space-y-2">
          <h1 className="text-3xl font-bold tracking-tight md:text-4xl">
            {t.title}
          </h1>
          <p className="text-muted-foreground leading-7">{t.intro}</p>
        </header>
        <section aria-label={t.single} className="space-y-4">
          <form
            onSubmit={submit}
            className="bg-card space-y-3 rounded-xl border p-4 sm:p-5"
          >
            <label htmlFor="ip-address" className="block text-sm font-semibold">
              {t.address}
            </label>
            <div className="flex flex-col gap-2 sm:flex-row">
              <Input
                ref={inputRef}
                id="ip-address"
                disabled={!interactive}
                value={ip}
                onChange={(event) => edit(event.target.value)}
                placeholder={
                  !interactive
                    ? t.preparing
                    : detecting
                      ? t.detectingPlaceholder
                      : t.placeholder
                }
                autoComplete="off"
                autoCapitalize="none"
                spellCheck={false}
                maxLength={45}
                className="min-w-0 font-mono sm:flex-1"
                aria-invalid={invalid || undefined}
                aria-describedby={invalid ? 'ip-help ip-error' : 'ip-help'}
              />
              <Button
                type="submit"
                aria-describedby="ip-notice"
                disabled={!interactive || loading}
                className="min-h-11 whitespace-normal sm:min-w-40"
              >
                {loading && (
                  <Loader2
                    className="mr-2 h-4 w-4 animate-spin"
                    aria-hidden="true"
                  />
                )}
                {!interactive ? t.prepare : loading ? t.checking : t.lookup}
              </Button>
              {loading && (
                <Button
                  type="button"
                  variant="outline"
                  className="whitespace-normal"
                  onClick={() => {
                    request.current?.abort();
                    setPendingIp('');
                    setError(t.cancelled);
                  }}
                >
                  {t.cancel}
                </Button>
              )}
            </div>
            <p
              className="text-muted-foreground text-xs leading-5"
              id="ip-notice"
            >
              {t.notice}
            </p>
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={!interactive || detecting || loading}
                aria-describedby="own-ip-notice"
                className="whitespace-normal"
                onClick={() => void detectIp()}
              >
                {detecting ? t.detecting : t.detect}
              </Button>
              <Button
                type="button"
                variant="ghost"
                className="whitespace-normal"
                size="sm"
                disabled={!interactive || loading}
                onClick={() => preset('8.8.8.8')}
              >
                {t.example4}
              </Button>
              <Button
                type="button"
                variant="ghost"
                className="whitespace-normal"
                size="sm"
                disabled={!interactive || loading}
                onClick={() => preset('2606:4700:4700::1111')}
              >
                {t.example6}
              </Button>
            </div>
            <p id="ip-help" className="text-muted-foreground text-xs leading-5">
              {t.examples}
            </p>
            <p
              id="own-ip-notice"
              className="text-muted-foreground text-xs leading-5"
            >
              {t.ownNotice}
            </p>
            {detectionStatus === 'failed' && (
              <p className="text-muted-foreground text-sm" role="status">
                {t.detectionFailed}
              </p>
            )}
            {detectionStatus === 'filled' && (
              <p className="text-muted-foreground text-sm" role="status">
                {t.filled}
              </p>
            )}
            {error && (
              <p
                id="ip-error"
                role="alert"
                className="text-destructive rounded-lg border border-current p-3 text-sm"
              >
                {error}
              </p>
            )}
          </form>
          <div role="status" aria-live="polite" className="text-sm font-medium">
            {!interactive
              ? t.preparing
              : loading
                ? interpolate(t.progress, { ip: pendingIp })
                : error
                  ? invalid
                    ? t.correct
                    : t.retry
                  : result && assessment
                    ? interpolate(t.done, {
                        badge: assessment.badge,
                        title: assessment.title,
                        ip: result.data.ip,
                      })
                    : t.ready}
          </div>
          {result && assessment && (
            <IpReport
              result={result}
              assessment={assessment}
              checkedAt={checkedAt}
              shareUrl={shareUrl}
              input={ip}
            />
          )}
        </section>
        {result && !loading && !error && <IpPartnerRecommendations />}
        <details
          ref={batchRef}
          className="section-anchor rounded-xl border p-4"
        >
          <summary className="cursor-pointer font-semibold">
            {t.batchToggle}
          </summary>
          <div className="pt-4">
            <IpBatchWorkspace />
          </div>
        </details>
        <p className="text-muted-foreground flex items-center gap-2 text-xs">
          <Globe2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          {t.caution}
        </p>
      </div>
      <section
        id="how-ip-risk-is-scored"
        className="section-anchor bg-muted/20 border-t"
      >
        <div className="container mx-auto grid max-w-6xl gap-4 px-4 py-10 md:grid-cols-[0.7fr_1.3fr]">
          <h2 className="text-2xl font-semibold">{t.scoringTitle}</h2>
          <p className="text-muted-foreground leading-7">{t.scoring}</p>
        </div>
      </section>
    </PartnerTrackingProvider>
  );
}
