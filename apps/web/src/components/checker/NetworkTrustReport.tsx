'use client';

import React from 'react';
import type { FingerprintResult } from '@creepjs/core';
import {
  AlertTriangle,
  CheckCircle2,
  Info,
  Network,
  RefreshCw,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import type { OwnIpState } from '@/components/checker/hooks/useOwnIp';
import {
  buildNetworkTrustModel,
  type TrustTone,
} from '@/components/checker/network-trust-model';
import { cn } from '@/lib/utils';
import { useLocale, useMessages } from '@/lib/i18n';
import { localePath } from '@/lib/locales';
import en from '@/messages/en/network.json';

interface NetworkTrustReportProps {
  result: FingerprintResult;
  ownIp: OwnIpState;
  onRetryIp: () => void;
}

const TONE_STYLES: Record<TrustTone, string> = {
  clear: 'border-success/30 bg-success/5 text-foreground',
  neutral: 'border-border bg-muted/40 text-foreground',
  review: 'border-warning/40 bg-warning/10 text-foreground',
};

export function NetworkTrustReport({
  result,
  ownIp,
  onRetryIp,
}: NetworkTrustReportProps) {
  const t = useMessages('network', en);
  const { locale, format } = useLocale();
  const model = buildNetworkTrustModel(result, ownIp, t, format);
  const VerdictIcon = model.tone === 'review' ? AlertTriangle : CheckCircle2;

  return (
    <section
      id="trust"
      className="section-anchor space-y-5 [overflow-wrap:anywhere]"
    >
      <Card className="overflow-hidden border-2">
        <CardHeader className="border-b">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
            <div className="space-y-2">
              <p className="text-primary text-xs font-semibold uppercase tracking-wider">
                {t.section}
              </p>
              <CardTitle className="flex items-center gap-2 text-2xl">
                <Network className="h-6 w-6 shrink-0" aria-hidden="true" />
                {t.title}
              </CardTitle>
            </div>
            <div
              className={cn(
                'inline-flex w-fit max-w-full items-center gap-2 rounded-full border px-3 py-1.5 text-sm font-semibold',
                TONE_STYLES[model.tone]
              )}
            >
              <VerdictIcon className="h-4 w-4 shrink-0" aria-hidden="true" />
              {model.headline}
            </div>
          </div>
          <p className="text-muted-foreground max-w-3xl text-sm leading-6">
            {model.summary}
          </p>
        </CardHeader>
        <CardContent className="space-y-6 pt-6">
          <div className="grid gap-3 md:grid-cols-2" aria-live="polite">
            {model.dimensions.map((dimension) => (
              <article
                key={dimension.label}
                className={cn(
                  'min-w-0 rounded-lg border p-4',
                  TONE_STYLES[dimension.tone]
                )}
              >
                <p className="text-xs font-semibold uppercase tracking-wider opacity-75">
                  {dimension.label}
                </p>
                <p className="mt-2 font-semibold">{dimension.value}</p>
                <p className="mt-1 text-sm leading-6 opacity-80">
                  {dimension.detail}
                </p>
              </article>
            ))}
          </div>

          <div className="grid gap-5 border-t pt-5 lg:grid-cols-[1fr_auto] lg:items-end">
            <div>
              <p className="mb-2 flex items-center gap-2 font-semibold">
                <Info className="h-4 w-4 shrink-0" aria-hidden="true" />
                {t.how}
              </p>
              <ul className="text-muted-foreground space-y-1 text-sm leading-6">
                {model.guidance.map((guidance) => (
                  <li key={guidance}>• {guidance}</li>
                ))}
              </ul>
            </div>
            <div className="min-w-0 space-y-2 lg:max-w-sm">
              <p
                id="network-action"
                className="text-muted-foreground text-xs leading-5"
              >
                {model.ip ? t.linkDisclosure : t.disclosure}
              </p>
              {model.ip ? (
                <Button asChild className="max-w-full whitespace-normal">
                  <a
                    aria-describedby="network-action"
                    href={`${localePath(locale, 'ip')}?q=${encodeURIComponent(model.ip.ip)}`}
                  >
                    {t.investigate}
                  </a>
                </Button>
              ) : (
                <Button
                  type="button"
                  variant="outline"
                  className="max-w-full whitespace-normal"
                  aria-describedby="network-action"
                  disabled={ownIp.status === 'loading'}
                  onClick={onRetryIp}
                >
                  {ownIp.status === 'error' && (
                    <RefreshCw
                      className="mr-2 h-4 w-4 shrink-0"
                      aria-hidden="true"
                    />
                  )}
                  {ownIp.status === 'idle'
                    ? t.detect
                    : ownIp.status === 'loading'
                      ? t.loading
                      : t.retry}
                </Button>
              )}
            </div>
          </div>

          <p className="text-muted-foreground border-t pt-4 text-xs leading-5">
            {t.limits}
          </p>
        </CardContent>
      </Card>
    </section>
  );
}
