'use client';

import React from 'react';
import {
  ArrowRight,
  Globe2,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { CopyButton } from '@/components/CopyButton';
import { useOwnIp } from '@/components/checker/hooks/useOwnIp';
import { useLocale, useMessages } from '@/lib/i18n';
import { localePath } from '@/lib/locales';
import en from '@/messages/en/home.json';

export function LiveIpCard() {
  const { locale } = useLocale();
  const t = useMessages('home', en).ip;
  const ipPath = localePath(locale, 'ip');
  const state = useOwnIp();
  const load = state.refresh;
  const data = state.data;
  const location = data?.location
    ? [data.location.city, data.location.region, data.location.country_code]
        .filter(Boolean)
        .join(', ')
    : '';
  const RiskIcon = data?.risk?.highRisk ? ShieldAlert : ShieldCheck;
  const verdict = data?.risk?.band || data?.risk?.verdict;

  return (
    <Card className="flex min-h-[22rem] min-w-0 flex-col overflow-hidden rounded-xl shadow-none">
      <CardHeader className="border-b px-5 py-4">
        <div className="flex items-center justify-between gap-4">
          <CardTitle as="h2" className="flex items-center gap-2 text-lg">
            <Globe2 className="h-5 w-5 shrink-0" aria-hidden="true" />
            {t.title}
          </CardTitle>
          {state.status === 'ready' && (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={() => void load()}
              aria-label={t.refresh}
            >
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
            </Button>
          )}
        </div>
      </CardHeader>
      <CardContent className="flex flex-1 flex-col justify-between gap-6 px-5 pb-5 pt-5">
        {state.status === 'idle' && (
          <div className="space-y-4">
            <p className="text-muted-foreground text-sm leading-6">
              {t.notice}
            </p>
            <Button
              className="max-w-full whitespace-normal"
              type="button"
              onClick={() => void load()}
            >
              {t.detect}
            </Button>
          </div>
        )}
        {state.status === 'loading' && (
          <div
            className="space-y-3"
            role="status"
            aria-live="polite"
            aria-label={t.loading}
          >
            <div className="bg-muted h-10 animate-pulse rounded-md" />
            <div className="bg-muted h-16 animate-pulse rounded-md" />
            <div className="bg-muted h-12 animate-pulse rounded-md" />
          </div>
        )}

        {state.status === 'error' && (
          <div className="space-y-4" role="alert">
            <p className="font-semibold">{t.unavailable}</p>
            <p className="text-muted-foreground text-sm leading-6">{t.error}</p>
            <Button type="button" variant="outline" onClick={() => void load()}>
              {t.retry}
            </Button>
          </div>
        )}

        {state.status === 'ready' && data && (
          <div className="space-y-5">
            <div>
              <p className="text-muted-foreground text-xs">{t.address}</p>
              <div className="mt-2 flex items-center gap-2">
                <code
                  dir="ltr"
                  className="bg-muted min-w-0 flex-1 break-all rounded-md px-3 py-2 font-mono text-sm font-bold"
                >
                  {data.ip}
                </code>
                <CopyButton
                  value={data.ip}
                  ariaLabel={t.copy}
                  successMessage={t.copied}
                />
              </div>
            </div>
            <dl className="space-y-3 text-sm">
              <div className="flex justify-between gap-4 border-b pb-3">
                <dt className="text-muted-foreground">{t.location}</dt>
                <dd className="text-end font-medium">
                  {location || t.missing}
                </dd>
              </div>
              <div className="flex justify-between gap-4 border-b pb-3">
                <dt className="text-muted-foreground">{t.network}</dt>
                <dd className="text-end font-medium">
                  {data.asn?.organization ??
                    (data.asn?.number != null
                      ? `AS${data.asn.number}`
                      : t.missing)}
                </dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-muted-foreground">{t.risk}</dt>
                <dd className="flex items-center gap-1.5 text-end font-medium">
                  {verdict && (
                    <RiskIcon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  )}
                  {verdict || (location ? t.geoOnly : t.missing)}
                </dd>
              </div>
            </dl>
            <p className="text-muted-foreground text-xs leading-5">
              {data.error === 'IP intelligence temporarily unavailable'
                ? t.temporary
                : data.error || t.explain}
            </p>
          </div>
        )}

        {data?.ip && (
          <p className="text-muted-foreground text-xs leading-5">{t.query}</p>
        )}
        <Button
          asChild
          variant="outline"
          className="w-full whitespace-normal text-center"
        >
          <a
            href={
              data?.ip ? `${ipPath}?q=${encodeURIComponent(data.ip)}` : ipPath
            }
          >
            {data?.ip ? t.report : t.checker}
            <ArrowRight className="ml-2 h-4 w-4" aria-hidden="true" />
          </a>
        </Button>
      </CardContent>
    </Card>
  );
}
