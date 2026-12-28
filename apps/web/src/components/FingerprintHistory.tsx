'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import type { FingerprintResult } from '@creepjs/core';
import {
  History,
  Trash2,
  TrendingUp,
  Calendar,
  Hash,
  Check,
} from 'lucide-react';
import { FingerprintComparison } from '@/components/FingerprintComparison';
import { toast } from 'sonner';
import { toStoredHistoryResult } from '@/lib/fingerprint-history';
import { useLocale, useMessages } from '@/lib/i18n';
import { interpolate } from '@/lib/messages';
import en from '@/messages/en/history.json';

interface FingerprintHistoryProps {
  onHistoryChange?: (history: readonly HistoryRecord[]) => void;
  currentResult: FingerprintResult;
  onCompare?: (selectedIds: string[]) => void;
}

export interface HistoryRecord extends FingerprintResult {
  id: string;
}

function isHistoryRecord(value: unknown): value is HistoryRecord {
  if (!value || typeof value !== 'object') return false;
  const record = value as Record<string, unknown>;
  return (
    typeof record.id === 'string' &&
    typeof record.fingerprintId === 'string' &&
    typeof record.timestamp === 'number' &&
    typeof record.confidence === 'number' &&
    typeof record.data === 'object' &&
    record.data !== null &&
    typeof record.timings === 'object' &&
    record.timings !== null
  );
}

const historyKey = 'creepjs_history';

function readHistory(): HistoryRecord[] {
  const value = localStorage.getItem(historyKey);
  if (value === null) return [];
  const parsed: unknown = JSON.parse(value);
  if (!Array.isArray(parsed) || !parsed.every(isHistoryRecord)) {
    // Never overwrite an unrecognized or damaged store.
    throw new Error('Invalid history');
  }
  return parsed;
}

export function historyRecord(result: FingerprintResult): HistoryRecord {
  return {
    ...toStoredHistoryResult(result),
    id: `${result.fingerprintId}-${result.timestamp}`,
  };
}

// Both lists have a limit of 50. Displaying them together must not hide
// a saved entry from history export when there are also temporary scans.
function recentFirst(records: readonly HistoryRecord[]): HistoryRecord[] {
  return [
    ...new Map(records.map((record) => [record.id, record])).values(),
  ].sort((a, b) => b.timestamp - a.timestamp);
}

export function newestScans(
  records: readonly HistoryRecord[]
): HistoryRecord[] {
  return recentFirst(records).slice(0, 50);
}

// Keep the original IDs and stored order (oldest first). Prior in-memory scans
// are never an input to this operation.
function saveScan(current: HistoryRecord): HistoryRecord[] {
  const saved = readHistory();
  if (
    saved.some(
      (record) =>
        record.fingerprintId === current.fingerprintId &&
        record.timestamp === current.timestamp
    )
  )
    return saved;
  const updated = [...saved, current]
    .sort((a, b) => a.timestamp - b.timestamp)
    .slice(-50);
  localStorage.setItem(historyKey, JSON.stringify(updated));
  return updated;
}

export function FingerprintHistory({
  currentResult,
  onCompare,
  onHistoryChange,
}: FingerprintHistoryProps) {
  const { format } = useLocale();
  const t = useMessages('history', en);
  const percent = new Intl.NumberFormat(format, {
    style: 'percent',
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  });
  const current = useMemo(() => historyRecord(currentResult), [currentResult]);
  const [session, setSession] = useState<HistoryRecord[]>([current]);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState<HistoryRecord[]>([]);
  const [storageError, setStorageError] = useState(false);
  const [selection, setSelection] = useState<string[]>([]);
  const [pair, setPair] = useState<string[]>([]);
  const comparison = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement | null>(null);
  const history = useMemo(
    () => recentFirst([...saved, ...session]),
    [saved, session]
  );
  const selected = selection.filter((id) =>
    history.some((record) => record.id === id)
  );
  const [older, newer] = pair.map((id) =>
    history.find((record) => record.id === id)
  );

  useEffect(() => {
    setSession((prev) => newestScans([...prev, current]));
  }, [current]);
  useEffect(() => {
    if (!saving) return;
    try {
      setSaved(saveScan(current));
    } catch {
      setStorageError(true);
      setSaving(false);
      setSaved([]);
    }
  }, [current, saving]);
  useEffect(() => onHistoryChange?.(history), [history, onHistoryChange]);
  useEffect(() => {
    if (pair.length) comparison.current?.focus();
  }, [pair]);

  function toggleSaving() {
    setStorageError(false);
    setSaved([]);
    setSaving(!saving);
    setSelection([]);
    setPair([]);
  }

  function deleteRecord(id: string) {
    try {
      if (saving && saved.some((record) => record.id === id)) {
        const updated = readHistory().filter((record) => record.id !== id);
        localStorage.setItem(historyKey, JSON.stringify(updated));
        setSaved(updated);
      }
      setSession((prev) => prev.filter((record) => record.id !== id));
      setSelection(selected.filter((item) => item !== id));
      if (pair.includes(id)) setPair([]);
      toast.success(t.deleted);
    } catch {
      toast.error(t.deleteFailed);
    }
  }

  function clearAllHistory() {
    if (!confirm(saving ? t.clearSaved : t.clearMemory)) return;
    try {
      if (saving) localStorage.removeItem(historyKey);
      setSession([]);
      setSaved([]);
      setSelection([]);
      setPair([]);
      toast.success(saving ? t.cleared : t.clearedPage);
    } catch {
      toast.error(t.clearFailed);
    }
  }

  function toggleSelectForCompare(id: string) {
    setSelection(
      selected.includes(id)
        ? selected.filter((item) => item !== id)
        : [...selected.slice(-1), id]
    );
  }

  function compare(ids: string[], button: HTMLButtonElement) {
    if (ids.length !== 2) return;
    trigger.current = button;
    setPair(
      history
        .filter((record) => ids.includes(record.id))
        .map(({ id }) => id)
        .reverse()
    );
    onCompare?.(ids);
    toast.info(t.comparing);
  }

  function closeComparison() {
    setPair([]);
    trigger.current?.focus();
  }

  // Calculate statistics
  const avgCoverage =
    history.length > 0
      ? history.reduce((sum, r) => sum + r.confidence, 0) / history.length
      : 0;

  const uniqueFingerprints = new Set(history.map((r) => r.fingerprintId)).size;

  const coverageTrend =
    history.length >= 2
      ? history[0].confidence - history[history.length - 1].confidence
      : 0;

  return (
    <div className="min-w-0 space-y-6 [overflow-wrap:anywhere]">
      {/* Statistics Card */}
      <Card>
        <CardHeader>
          <CardTitle as="h2" className="flex items-center gap-2">
            <History className="h-5 w-5" />
            {t.title}
          </CardTitle>
          <CardDescription>{t.intro}</CardDescription>
          <CardDescription>
            {saving ? t.saving : t.memory} {t.redacted}
          </CardDescription>
          {storageError && (
            <p className="text-destructive text-sm" role="alert">
              {t.blocked}
            </p>
          )}
          <Button
            type="button"
            className="max-w-full self-start whitespace-normal"
            variant="outline"
            onClick={toggleSaving}
          >
            {storageError ? t.retry : saving ? t.disable : t.enable}
          </Button>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 md:grid-cols-4">
            <div className="bg-muted/50 space-y-1 rounded-lg p-4">
              <div className="text-muted-foreground flex items-center gap-2 text-sm">
                <History className="h-4 w-4" />
                <span>{t.total}</span>
              </div>
              <div className="text-2xl font-bold">{history.length}</div>
            </div>
            <div className="bg-muted/50 space-y-1 rounded-lg p-4">
              <div className="text-muted-foreground flex items-center gap-2 text-sm">
                <Hash className="h-4 w-4" />
                <span>{t.unique}</span>
              </div>
              <div className="text-2xl font-bold">{uniqueFingerprints}</div>
            </div>
            <div className="bg-muted/50 space-y-1 rounded-lg p-4">
              <div className="text-muted-foreground flex items-center gap-2 text-sm">
                <Check className="h-4 w-4" />
                <span>{t.average}</span>
              </div>
              <div className="text-2xl font-bold">
                {percent.format(avgCoverage)}
              </div>
            </div>
            <div className="bg-muted/50 space-y-1 rounded-lg p-4">
              <div className="text-muted-foreground flex items-center gap-2 text-sm">
                <TrendingUp className="h-4 w-4" />
                <span>{t.trend}</span>
              </div>
              <div
                className={`text-2xl font-bold ${
                  coverageTrend > 0
                    ? 'text-green-800 dark:text-green-400'
                    : coverageTrend < 0
                      ? 'text-red-700 dark:text-red-400'
                      : ''
                }`}
              >
                {coverageTrend > 0 ? '+' : ''}
                {percent.format(coverageTrend)}
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="mt-4 flex flex-wrap gap-3">
            <Button
              variant="outline"
              size="sm"
              className="max-w-full whitespace-normal"
              onClick={(event) => compare(selected, event.currentTarget)}
              disabled={selected.length !== 2}
            >
              {interpolate(t.selected, { count: selected.length })}
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="max-w-full whitespace-normal"
              onClick={(event) =>
                compare(
                  history.slice(0, 2).map(({ id }) => id),
                  event.currentTarget
                )
              }
              disabled={history.length < 2}
            >
              {t.latest}
            </Button>
            <Button
              variant="destructive"
              size="sm"
              onClick={clearAllHistory}
              disabled={history.length === 0}
              className="max-w-full whitespace-normal"
            >
              <Trash2 className="mr-2 h-4 w-4" />
              {t.clear}
            </Button>
          </div>
        </CardContent>
      </Card>

      {older && newer && (
        <div
          tabIndex={-1}
          ref={comparison}
          role="region"
          aria-label={t.comparison}
          className="scroll-mt-32"
        >
          <FingerprintComparison
            fingerprint1={older}
            fingerprint2={newer}
            onClose={closeComparison}
          />
        </div>
      )}

      {/* History Records */}
      {history.length === 0 ? (
        <Card>
          <CardContent className="pt-6">
            <div className="text-muted-foreground py-8 text-center">
              <History className="mx-auto mb-4 h-12 w-12 opacity-50" />
              <p>{t.empty}</p>
            </div>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {history.map((record, index) => {
            const isSelected = selected.includes(record.id);
            const isCurrent = record.id === current.id;

            return (
              <Card
                key={record.id}
                className={`transition-all ${
                  isSelected ? 'border-primary border-2' : ''
                } ${isCurrent ? 'bg-primary/5' : ''}`}
              >
                <CardContent className="pt-6">
                  <div className="flex items-start gap-4">
                    {/* Selection Checkbox */}
                    <button
                      type="button"
                      onClick={() => toggleSelectForCompare(record.id)}
                      aria-label={interpolate(t.select, {
                        number: history.length - index,
                      })}
                      aria-pressed={isSelected}
                      className={`flex h-11 w-11 flex-shrink-0 items-center justify-center rounded border-2 transition-all ${
                        isSelected
                          ? 'bg-primary border-primary text-primary-foreground'
                          : 'border-muted-foreground/30 hover:border-primary'
                      }`}
                    >
                      {isSelected && <Check className="h-4 w-4" />}
                    </button>

                    {/* Record Info */}
                    <div className="min-w-0 flex-1 space-y-3">
                      <div className="flex items-start justify-between">
                        <div className="min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            {isCurrent && (
                              <span className="bg-primary text-primary-foreground rounded-full px-2 py-1 text-xs">
                                {t.current}
                              </span>
                            )}
                            <span className="text-muted-foreground text-xs">
                              #{history.length - index} ·{' '}
                              {saved.some((item) => item.id === record.id)
                                ? t.saved
                                : t.memoryOnly}
                            </span>
                          </div>
                          <div className="text-muted-foreground flex items-center gap-2 text-sm">
                            <Calendar className="h-4 w-4" />
                            <span>
                              {new Date(record.timestamp).toLocaleString(
                                format
                              )}
                            </span>
                          </div>
                        </div>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => deleteRecord(record.id)}
                          aria-label={interpolate(t.delete, {
                            number: history.length - index,
                          })}
                          className="text-destructive hover:text-destructive"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>

                      <div className="grid gap-4 md:grid-cols-3">
                        <div className="space-y-1">
                          <div className="text-muted-foreground text-xs">
                            {t.id}
                          </div>
                          <code
                            dir="ltr"
                            className="break-all font-mono text-sm"
                          >
                            {record.fingerprintId}
                          </code>
                        </div>
                        <div className="space-y-1">
                          <div className="text-muted-foreground text-xs">
                            {t.coverage}
                          </div>
                          <div className="flex items-center gap-2">
                            <div
                              className={`text-lg font-bold ${
                                record.confidence >= 0.8
                                  ? 'text-green-800 dark:text-green-400'
                                  : record.confidence >= 0.6
                                    ? 'text-yellow-800 dark:text-yellow-400'
                                    : 'text-red-700 dark:text-red-400'
                              }`}
                            >
                              {percent.format(record.confidence)}
                            </div>
                            <div className="bg-muted h-2 flex-1 overflow-hidden rounded-full">
                              <div
                                className={`h-full rounded-full ${
                                  record.confidence >= 0.8
                                    ? 'bg-green-500'
                                    : record.confidence >= 0.6
                                      ? 'bg-yellow-500'
                                      : 'bg-red-500'
                                }`}
                                style={{ width: `${record.confidence * 100}%` }}
                              />
                            </div>
                          </div>
                        </div>
                        <div className="space-y-1">
                          <div className="text-muted-foreground text-xs">
                            {t.duration}
                          </div>
                          <div className="text-sm font-medium">
                            {record.timings.total == null
                              ? t.missing
                              : interpolate(t.ms, {
                                  value: Math.round(record.timings.total),
                                })}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
