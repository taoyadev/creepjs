'use client';

import React from 'react';
import { useLocale, useMessages } from '@/lib/i18n';
import en from '@/messages/en/checker.json';
import { Info, ScanLine } from 'lucide-react';
import type { SharedCheckerSnapshot } from '@/components/checker/hooks/useCheckerUrlState';

interface SharedResultBannerProps {
  snapshot: SharedCheckerSnapshot | null;
  currentFingerprintId?: string;
  failed?: boolean;
}

export function SharedResultBanner({
  snapshot,
  currentFingerprintId,
  failed,
}: SharedResultBannerProps) {
  const { snapshot: t } = useMessages('checker', en);
  const { format } = useLocale();
  if (!snapshot) return null;

  const comparison =
    currentFingerprintId === undefined
      ? failed
        ? t.error
        : t.pending
      : currentFingerprintId === snapshot.fingerprintId
        ? t.same
        : t.different;

  return (
    <aside
      className="border-primary/25 bg-primary/5 rounded-xl border p-4"
      aria-label={t.label}
    >
      <div className="flex items-start gap-3">
        <Info
          className="text-primary mt-0.5 h-5 w-5 shrink-0"
          aria-hidden="true"
        />
        <div className="min-w-0 space-y-2">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <p className="font-semibold">{t.title}</p>
            <code
              dir="ltr"
              className="bg-background max-w-full break-all rounded border px-2 py-0.5 font-mono text-xs"
            >
              {snapshot.fingerprintId}
            </code>
          </div>
          <p className="text-muted-foreground text-sm leading-6">
            {t.hint} {comparison}
          </p>
          <dl className="flex flex-wrap gap-x-5 gap-y-1 text-xs">
            {snapshot.coverage !== null && (
              <div className="flex gap-1">
                <dt className="text-muted-foreground">{t.coverage}</dt>
                <dd className="font-semibold">
                  {(snapshot.coverage / 100).toLocaleString(format, {
                    style: 'percent',
                    minimumFractionDigits: 1,
                    maximumFractionDigits: 1,
                  })}
                </dd>
              </div>
            )}
            {snapshot.baselineCount !== null && (
              <div className="flex gap-1">
                <dt className="text-muted-foreground">{t.baseline}</dt>
                <dd className="font-semibold">
                  {snapshot.baselineCount.toLocaleString(format)}
                </dd>
              </div>
            )}
          </dl>
        </div>
        <ScanLine
          className="text-primary/60 ms-auto hidden h-5 w-5 shrink-0 sm:block"
          aria-hidden="true"
        />
      </div>
    </aside>
  );
}
