'use client';

import { useEffect, useRef } from 'react';
import { ShieldAlert } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { CopyButton } from '@/components/CopyButton';
import { useMessages, useLocale } from '@/lib/i18n';
import { localePath } from '@/lib/locales';
import { interpolate } from '@/lib/messages';
import type { assessIpResult } from '@/lib/ip-result';
import type { PublicIpLookupResult } from '@/lib/public-ip-lookup';
import en from '@/messages/en/ip.json';

function display(value: unknown, t: typeof en) {
  if (typeof value === 'string' && value.trim()) return value;
  if (typeof value === 'number' && Number.isFinite(value)) return String(value);
  if (typeof value === 'boolean') return value ? t.detected : t.notFlagged;
  return t.missing;
}

function Metric({ name, value }: { name: string; value: unknown }) {
  const t = useMessages('ip', en);
  return (
    <div className="grid grid-cols-2 gap-4 border-b py-2.5 last:border-0">
      <dt className="text-muted-foreground">{name}</dt>
      <dd className="break-words text-end font-medium [overflow-wrap:anywhere]">
        {display(value, t)}
      </dd>
    </div>
  );
}

interface IpReportProps {
  result: PublicIpLookupResult;
  assessment: ReturnType<typeof assessIpResult>;
  input: string;
  shareUrl: string;
  checkedAt: string;
}

export function IpReport({
  result,
  assessment,
  input,
  shareUrl,
  checkedAt,
}: IpReportProps) {
  const t = useMessages('ip', en);
  const { locale, format } = useLocale();
  const resultHeadingRef = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    resultHeadingRef.current?.focus();
  }, [result]);
  const { location, network, routing, score, classification } = result.data;
  const signals = Array.isArray(result.data.evidence?.signals)
    ? result.data.evidence.signals
    : [];

  return (
    <>
      <section
        aria-labelledby="ip-verdict"
        className={`space-y-3 rounded-xl border p-5 ${assessment.elevated ? 'border-amber-600/40 bg-amber-500/5' : 'bg-muted/30'}`}
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-muted-foreground text-xs">
            {assessment.badge} · {interpolate(t.checked, { time: checkedAt })}
            {result.cached ? ' · ' + t.cached : ''}
          </p>
          <code className="break-all text-sm font-semibold">
            {result.data.ip}
          </code>
        </div>
        <h2
          id="ip-verdict"
          ref={resultHeadingRef}
          tabIndex={-1}
          className="text-xl font-bold"
        >
          {assessment.title}
        </h2>
        <p className="text-sm leading-6">{assessment.explanation}</p>
        {score?.risk_score != null && (
          <p className="font-semibold">
            {t.risk} · {display(score.risk_score, t)}
            {score.band ? ` · ${score.band}` : ''}
            {score.verdict ? ` · ${score.verdict}` : ''}
          </p>
        )}
        {assessment.missing.length > 0 && (
          <p className="text-sm">
            <strong>{t.missing}</strong> ·{' '}
            {interpolate(t.unknownFields, {
              fields: new Intl.ListFormat(format).format(assessment.missing),
            })}
          </p>
        )}
        <div className="flex flex-wrap gap-2">
          <CopyButton
            value={shareUrl}
            label={t.copyLink}
            className="whitespace-normal"
            variant="outline"
          />
          <CopyButton
            value={JSON.stringify(result, null, 2)}
            label={t.copyJson}
            className="whitespace-normal"
            variant="outline"
          />
        </div>
        {input.trim() !== result.data.ip && (
          <p className="text-sm font-medium">
            {interpolate(t.changed, { ip: result.data.ip })}
          </p>
        )}
      </section>
      <div className="grid min-w-0 gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-lg">{t.flags}</CardTitle>
          </CardHeader>
          <CardContent>
            <dl className="text-sm">
              <Metric name={t.proxy} value={classification?.is_proxy} />
              <Metric name="VPN" value={classification?.is_vpn} />
              <Metric name="Tor" value={classification?.is_tor} />
              <Metric
                name={t.datacenter}
                value={classification?.is_datacenter}
              />
              <Metric name={t.threat} value={classification?.threat_level} />
              <Metric name={t.action} value={score?.recommended_action} />
            </dl>
            <p className="text-muted-foreground mt-3 text-xs leading-5">
              {t.flagInfo}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-lg">{t.network}</CardTitle>
          </CardHeader>
          <CardContent>
            <dl className="text-sm">
              <Metric name="ASN" value={network?.asn ?? routing?.origin_asn} />
              <Metric
                name={t.organization}
                value={network?.org ?? network?.owner}
              />
              <Metric
                name={t.category}
                value={network?.category ?? classification?.usage_type}
              />
              <Metric name={t.service} value={network?.service_role} />
              <Metric name={t.prefix} value={routing?.prefix} />
              <Metric name="RPKI" value={routing?.rpki_status} />
            </dl>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-lg">{t.location}</CardTitle>
          </CardHeader>
          <CardContent>
            <dl className="text-sm">
              <Metric
                name={t.country}
                value={location?.country ?? location?.country_code}
              />
              <Metric name={t.city} value={location?.city} />
              <Metric name={t.region} value={location?.region} />
              <Metric name={t.timezone} value={location?.timezone} />
              <Metric
                name={t.coordinates}
                value={
                  typeof location?.latitude === 'number' &&
                  typeof location.longitude === 'number'
                    ? `${location.latitude}, ${location.longitude}`
                    : undefined
                }
              />
            </dl>
            <p className="text-muted-foreground mt-3 text-xs leading-5">
              {t.locationInfo}
            </p>
          </CardContent>
        </Card>
      </div>
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-lg">{t.evidence}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          {signals.length ? (
            <ul className="space-y-3">
              {signals.map((signal, index) => (
                <li
                  key={index}
                  className="bg-muted/40 space-y-2 rounded-lg p-3"
                >
                  <p className="flex flex-wrap items-center gap-2 text-sm font-semibold">
                    <ShieldAlert className="h-4 w-4" aria-hidden="true" />
                    {signal.label ?? t.signal}
                    <span className="text-muted-foreground font-normal">
                      {[
                        signal.severity,
                        signal.confidence &&
                          interpolate(t.confidence, {
                            confidence: signal.confidence,
                          }),
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    </span>
                  </p>
                  {signal.description && (
                    <p className="text-muted-foreground text-sm leading-6">
                      {signal.description}
                    </p>
                  )}
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-muted-foreground text-sm leading-6">
              {t.noEvidence}
            </p>
          )}
          <a
            className="text-primary inline-flex min-h-11 items-center text-sm underline underline-offset-4"
            hrefLang="en"
            href="/ip-lookup/how-to-tell-if-an-ip-is-a-proxy"
          >
            {t.guide}
          </a>
        </CardContent>
      </Card>
      <details className="rounded-lg border p-4">
        <summary className="cursor-pointer text-sm font-semibold">
          {t.limits}
        </summary>
        <div className="text-muted-foreground space-y-3 pt-3 text-sm leading-6">
          <p>{t.freshness}</p>
          <p>
            {interpolate(t.remaining, {
              remaining: result.rateLimit?.remaining ?? t.notReported,
              limit: result.rateLimit?.limit ?? t.notReported,
            })}{' '}
            {result.rateLimit?.reset != null
              ? interpolate(t.reset, {
                  time: new Date(result.rateLimit.reset * 1000).toLocaleString(
                    format
                  ),
                })
              : t.noReset}
          </p>
          <p>
            {t.handlingInfo}{' '}
            <a href={localePath(locale, 'privacy')} className="underline">
              {t.privacy}
            </a>
          </p>
        </div>
      </details>
    </>
  );
}
