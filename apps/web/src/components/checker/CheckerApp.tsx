'use client';

import dynamic from 'next/dynamic';
import { useLocale, useMessages } from '@/lib/i18n';
import { interpolate } from '@/lib/messages';
import { useProgressLabel } from '@/lib/progress-label';
import en from '@/messages/en/checker.json';
import enCards from '@/messages/en/cards.json';
import type { HistoryRecord } from '@/components/FingerprintHistory';
import { Suspense, useEffect, useRef, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { CopyButton } from '@/components/CopyButton';
import { collectorTabs, type CollectorTabKey } from '@creepjs/core';
import { RefreshCw } from 'lucide-react';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { trackEvent } from '@/lib/analytics';
import { ScanProgress } from '@/components/checker/ScanProgress';
import { SharedResultBanner } from '@/components/checker/SharedResultBanner';
import { useFingerprintScan } from '@/components/checker/hooks/useFingerprintScan';
import { useCheckerUrlState } from '@/components/checker/hooks/useCheckerUrlState';
import { useOwnIp } from '@/components/checker/hooks/useOwnIp';
import { NetworkTrustReport } from '@/components/checker/NetworkTrustReport';
import type { ExportReportProps } from '@/components/ExportReport';
import {
  renderCollectorCard,
  tabCollectors,
} from '@/components/checker/cards/renderCollectorCard';

// Input that means the visitor is scrolling on their own, which cancels a
// pending jump to a deep-linked report section.
const FORGET_EVENTS = ['wheel', 'touchmove', 'keydown'] as const;
const SCROLL_KEYS = new Set([
  'ArrowUp',
  'ArrowDown',
  'PageUp',
  'PageDown',
  'Home',
  'End',
  ' ',
]);

function PanelSkeleton({ panel }: { panel: keyof typeof en.panels }) {
  const { panels } = useMessages('checker', en);
  return (
    <Card>
      <CardHeader>
        <CardTitle>{panels[panel]}</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          <div className="bg-muted h-4 w-1/3 animate-pulse rounded" />
          <div className="bg-muted h-4 w-full animate-pulse rounded" />
          <div className="bg-muted h-4 w-5/6 animate-pulse rounded" />
          <div className="bg-muted h-24 w-full animate-pulse rounded" />
        </div>
      </CardContent>
    </Card>
  );
}

function ReportLoadingFallback() {
  const { panels } = useMessages('checker', en);
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label={panels.loading}
      className="space-y-6"
    >
      <span className="sr-only">{panels.loading}</span>
      <PanelSkeleton panel="report" />
      <div className="grid gap-6 md:grid-cols-2">
        <PanelSkeleton panel="dashboard" />
        <PanelSkeleton panel="network" />
      </div>
    </div>
  );
}

const ConfidenceDashboard = dynamic(
  () =>
    import('@/components/ConfidenceDashboard').then(
      (mod) => mod.ConfidenceDashboard
    ),
  {
    ssr: false,
    loading: () => <PanelSkeleton panel="dashboard" />,
  }
);

const UniquenessAnalysis = dynamic(
  () =>
    import('@/components/UniquenessAnalysis').then(
      (mod) => mod.UniquenessAnalysis
    ),
  {
    ssr: false,
    loading: () => <PanelSkeleton panel="analysis" />,
  }
);

const FingerprintHistory = dynamic(
  () =>
    import('@/components/FingerprintHistory').then(
      (mod) => mod.FingerprintHistory
    ),
  {
    ssr: false,
    loading: () => <PanelSkeleton panel="history" />,
  }
);

const ExportReport = dynamic<ExportReportProps>(
  () => import('@/components/ExportReport').then((mod) => mod.ExportReport),
  {
    ssr: false,
    loading: () => <PanelSkeleton panel="export" />,
  }
);

export function CheckerApp() {
  const { format, dir } = useLocale();
  const t = useMessages('checker', en);
  const cards = useMessages('cards', enCards);
  const [history, setHistory] = useState<readonly HistoryRecord[]>([]);
  const {
    fingerprint,
    baseline,
    baselineStatus,
    compareBaseline,
    progress,
    status,
    comparisonFailure,
    scan,
  } = useFingerprintScan();
  const { tab, snapshot, setTab, buildSnapshotUrl } = useCheckerUrlState();
  const ownIp = useOwnIp();
  const [analysisOpen, setAnalysisOpen] = useState(false);
  const loading = status === 'loading';
  const currentCollector = useProgressLabel(progress.currentCollector);
  // Report sections such as #history and #trust mount only after the first
  // scan, so a link to one has nothing to scroll to while the scan runs.
  // Remember the target and jump there when the report appears, unless the
  // visitor has started scrolling in the meantime.
  const pendingAnchor = useRef<string | null>(null);
  useEffect(() => {
    const remember = () => {
      const id = window.location.hash.slice(1);
      pendingAnchor.current = id && !document.getElementById(id) ? id : null;
    };
    const forget = (event: Event) => {
      if (event instanceof KeyboardEvent && !SCROLL_KEYS.has(event.key)) return;
      pendingAnchor.current = null;
    };
    remember();
    window.addEventListener('hashchange', remember);
    for (const name of FORGET_EVENTS)
      window.addEventListener(name, forget, { passive: true });
    return () => {
      window.removeEventListener('hashchange', remember);
      for (const name of FORGET_EVENTS)
        window.removeEventListener(name, forget);
    };
  }, []);
  useEffect(() => {
    const id = fingerprint ? pendingAnchor.current : null;
    const target = id ? document.getElementById(id) : null;
    if (!target) return;
    pendingAnchor.current = null;
    target.scrollIntoView({ behavior: 'instant' });
  }, [fingerprint]);

  if (!fingerprint) {
    const pending = status !== 'error';
    // Hold the report's place while the first scan runs. The report is
    // several screens tall; without this reservation the explanation sections
    // below render in the first viewport and jump away when it arrives. After
    // a failure the page is left at its natural height.
    return (
      <div className={pending ? 'min-h-[100svh] space-y-4' : 'space-y-4'}>
        <SharedResultBanner snapshot={snapshot} failed={!pending} />
        <ScanProgress
          status={pending ? 'loading' : 'error'}
          progress={progress}
          error={pending ? null : t.progress.error}
          onRetry={() => void scan()}
        />
        {pending && (
          <div aria-hidden="true" className="space-y-4">
            <div className="bg-muted h-40 animate-pulse rounded-lg" />
            <div className="grid gap-4 md:grid-cols-2">
              <div className="bg-muted h-56 animate-pulse rounded-lg" />
              <div className="bg-muted h-56 animate-pulse rounded-lg" />
            </div>
          </div>
        )}
      </div>
    );
  }

  const shareUrl = buildSnapshotUrl({
    fingerprintId: fingerprint.fingerprintId,
    coverage: fingerprint.confidence * 100,
    baselineCount: baseline?.totalSamples ?? null,
  });
  const coverage = fingerprint.coverage;

  return (
    <Suspense fallback={<ReportLoadingFallback />}>
      <div className="space-y-5">
        <SharedResultBanner
          snapshot={snapshot}
          currentFingerprintId={fingerprint.fingerprintId}
        />
        <Card className="bg-primary/5 border-primary/20" aria-busy={loading}>
          <CardHeader className="pb-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <CardTitle>{t.summary.id}</CardTitle>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="max-w-full whitespace-normal"
                onClick={() => void scan()}
                disabled={loading}
              >
                <RefreshCw
                  className={`me-2 h-4 w-4 shrink-0 ${loading ? 'animate-spin' : ''}`}
                  aria-hidden="true"
                />
                {loading ? t.summary.scanning : t.summary.rerun}
              </Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-muted-foreground text-xs leading-5">
              {t.summary.shareNotice}
            </p>
            <div className="flex min-w-0 flex-wrap items-center gap-3">
              <code
                dir="ltr"
                className="min-w-0 flex-auto break-all font-mono text-lg font-bold"
              >
                {fingerprint.fingerprintId}
              </code>
              <CopyButton
                value={fingerprint.fingerprintId}
                variant="outline"
                ariaLabel={t.summary.copyId}
                successMessage={t.summary.copiedId}
                onCopied={() =>
                  trackEvent('fingerprint_copied', { surface: 'checker' })
                }
              />
              <CopyButton
                value={shareUrl}
                label={t.summary.copyLink}
                className="max-w-full whitespace-normal"
                variant="outline"
                disabled={!shareUrl}
                successMessage={t.summary.copiedLink}
              />
            </div>
            <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {[
                [
                  t.summary.coverage,
                  fingerprint.confidence.toLocaleString(format, {
                    style: 'percent',
                    minimumFractionDigits: 1,
                    maximumFractionDigits: 1,
                  }),
                ],
                [
                  t.summary.returned,
                  coverage.successful.toLocaleString(format),
                ],
                [
                  t.summary.failed,
                  `${coverage.failed.toLocaleString(format)} / ${coverage.skipped.toLocaleString(format)}`,
                ],
                [
                  t.summary.duration,
                  Math.round(fingerprint.timings.total ?? 0).toLocaleString(
                    format,
                    { style: 'unit', unit: 'millisecond' }
                  ),
                ],
              ].map(([label, value]) => (
                <div
                  key={label}
                  className="bg-background rounded-lg border p-3"
                >
                  <dt className="text-muted-foreground text-xs">{label}</dt>
                  <dd className="mt-1 font-semibold">{value}</dd>
                </div>
              ))}
            </dl>
            <p className="text-muted-foreground text-xs leading-5">
              {interpolate(t.summary.quality, {
                time: new Date(fingerprint.timestamp).toLocaleTimeString(
                  format
                ),
              })}
            </p>
            {(coverage.failed > 0 || coverage.skipped > 0) && (
              <p className="text-sm" role="status">
                {t.summary.partial}
              </p>
            )}
            {loading && (
              <div role="status" className="text-sm">
                {interpolate(t.summary.refreshing, {
                  current: progress.current.toLocaleString(format),
                  total: progress.total.toLocaleString(format),
                  collector: currentCollector,
                })}
              </div>
            )}
            {status === 'error' && (
              <p role="alert" className="text-destructive text-sm">
                {t.progress.error} {t.summary.retained}
              </p>
            )}
            <nav
              aria-label={t.summary.actions}
              className="flex flex-wrap gap-x-5 gap-y-2 text-sm"
            >
              <a
                href="#collector-results"
                className="text-primary underline underline-offset-4"
              >
                {t.summary.inspect}
              </a>
              <a
                href="#population"
                className="text-primary underline underline-offset-4"
              >
                {t.summary.optional}
              </a>
              <a
                href="#history"
                className="text-primary underline underline-offset-4"
              >
                {t.summary.compare}
              </a>
              <a
                href="#export-report"
                className="text-primary underline underline-offset-4"
              >
                {t.summary.export}
              </a>
            </nav>
          </CardContent>
        </Card>

        <section
          id="collector-results"
          className="section-anchor space-y-3"
          aria-label={t.collectors}
        >
          <h2 className="text-xl font-semibold">{t.observed}</h2>
          <Tabs
            dir={dir}
            value={tab}
            onValueChange={(value) => setTab(value as CollectorTabKey)}
            className="w-full"
          >
            <TabsList
              aria-label={t.filter}
              className="flex h-auto w-full justify-start overflow-x-auto"
            >
              {collectorTabs.map((entry) => (
                <TabsTrigger
                  key={entry.key}
                  value={entry.key}
                  className="min-h-10 shrink-0"
                >
                  {cards.tabs[entry.key]}
                </TabsTrigger>
              ))}
            </TabsList>
            {collectorTabs.map(({ key: tabKey }) => (
              <TabsContent key={tabKey} value={tabKey} className="mt-4">
                <div className="collector-grid grid min-w-0 grid-cols-1 gap-4 md:grid-cols-2">
                  {tabCollectors[tabKey].map(({ key, tab: cardTab }) =>
                    renderCollectorCard[cardTab](
                      key,
                      fingerprint,
                      baseline,
                      cards,
                      format
                    )
                  )}
                </div>
              </TabsContent>
            ))}
          </Tabs>
        </section>

        <NetworkTrustReport
          result={fingerprint}
          ownIp={ownIp}
          onRetryIp={() => void ownIp.refresh()}
        />
        <section
          id="population"
          className="section-anchor space-y-3 rounded-xl border p-5"
          aria-labelledby="population-title"
        >
          <h2 id="population-title" className="text-lg font-semibold">
            {t.population.title}
          </h2>
          <p className="text-muted-foreground text-sm leading-6">
            {t.guide.request}{' '}
            <a
              className="text-primary underline underline-offset-4"
              href="#comparison-guide"
            >
              {t.population.method}
            </a>
          </p>
          {baselineStatus !== 'ready' && (
            <Button
              type="button"
              className="max-w-full whitespace-normal"
              variant="outline"
              disabled={baselineStatus === 'loading' || loading}
              onClick={() => void compareBaseline()}
            >
              {baselineStatus === 'loading'
                ? t.population.loading
                : baselineStatus === 'error'
                  ? t.population.retry
                  : t.guideLabels.request}
            </Button>
          )}
          {baselineStatus === 'error' && (
            <p role="alert" className="text-destructive text-sm">
              {t.population[comparisonFailure?.reason ?? 'failed']}
              {comparisonFailure?.reason === 'quota' &&
                comparisonFailure.retryAfter !== null &&
                comparisonFailure.retryAfter >= 0 && (
                  <>
                    {' '}
                    {interpolate(t.population.retryAfter, {
                      seconds:
                        comparisonFailure.retryAfter.toLocaleString(format),
                    })}
                  </>
                )}
            </p>
          )}
          {baselineStatus === 'loading' && (
            <p role="status" className="text-muted-foreground text-sm">
              {t.population.requesting}
            </p>
          )}
          {baselineStatus === 'ready' && (
            <UniquenessAnalysis baseline={baseline} />
          )}
        </section>
        <details
          className="rounded-xl border p-5"
          onToggle={(event) => setAnalysisOpen(event.currentTarget.open)}
        >
          <summary className="cursor-pointer font-semibold">
            {t.inspectCoverage}
          </summary>
          {analysisOpen && (
            <div className="space-y-5 pt-4">
              <ConfidenceDashboard result={fingerprint} baseline={baseline} />
            </div>
          )}
        </details>
        <section id="history" className="section-anchor">
          <FingerprintHistory
            currentResult={fingerprint}
            onHistoryChange={setHistory}
          />
        </section>
        <section id="export-report" className="section-anchor">
          <ExportReport
            history={history}
            result={fingerprint}
            ipSummary={ownIp.status === 'ready' ? ownIp.data : undefined}
          />
        </section>
      </div>
    </Suspense>
  );
}
