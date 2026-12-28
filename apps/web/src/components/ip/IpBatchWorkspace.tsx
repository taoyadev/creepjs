'use client';

import React from 'react';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { FormEvent } from 'react';
import {
  AlertCircle,
  Download,
  KeyRound,
  Layers3,
  Loader2,
  Play,
} from 'lucide-react';
import { toast } from 'sonner';
import { useMessages, useLocale } from '@/lib/i18n';
import { interpolate, plural } from '@/lib/messages';
import en from '@/messages/en/ip.json';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { ApiError, fetchJson } from '@/lib/api-client';
import {
  batchFailureReason,
  IP_BATCH_MAX_ENTRIES,
  buildIpBatchCsv,
  parseIpBatchInput,
  validateIpBatchInput,
  type IpBatchResponse,
} from '@/lib/ip-batch';
import { IpBatchResultsTable } from './IpBatchResultsTable';

function retryMessage(seconds: number, messages: typeof en, format: string) {
  return interpolate(messages.batch.tryAgain, {
    duration: plural(messages.errors.seconds, seconds, format),
  });
}

function requestErrorMessage(
  error: unknown,
  messages: typeof en,
  format: string
) {
  if (!(error instanceof ApiError)) return messages.errors.network;
  const { batch: t } = messages;
  const body =
    typeof error.body === 'object' && error.body !== null ? error.body : {};
  const seconds =
    'resetIn' in body && typeof body.resetIn === 'number'
      ? body.resetIn
      : error.retryAfter;
  const explanation =
    'abortedReason' in body
      ? batchFailureReason(body.abortedReason, t.reasons)
      : error.status === 401 || error.status === 403
        ? t.invalidToken
        : error.status === 400 || error.status === 413
          ? t.invalidInput
          : error.status === 429
            ? t.limit
            : error.status === 408
              ? messages.errors.timeout
              : messages.errors.unavailable;
  return seconds != null
    ? explanation + ' ' + retryMessage(seconds, messages, format)
    : explanation;
}

export function IpBatchWorkspace() {
  const messages = useMessages('ip', en);
  const t = messages.batch;
  const { format } = useLocale();
  const [token, setToken] = useState('');
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [response, setResponse] = useState<IpBatchResponse | null>(null);
  const resultsHeadingRef = useRef<HTMLHeadingElement>(null);
  const errorAlertRef = useRef<HTMLDivElement>(null);

  const parsed = useMemo(() => parseIpBatchInput(input), [input]);
  const validationErrors = useMemo(
    () => validateIpBatchInput(parsed, token.trim().length > 0, t.validation),
    [parsed, token, t.validation]
  );

  useEffect(() => {
    if (response) resultsHeadingRef.current?.focus();
  }, [response]);

  useEffect(() => {
    if (error) errorAlertRef.current?.focus();
  }, [error]);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (validationErrors.length > 0 || loading) return;

    setLoading(true);
    setError(null);
    setResponse(null);
    try {
      const data = await fetchJson<IpBatchResponse>('/v1/ip/batch', {
        method: 'POST',
        retry: false,
        timeoutMs: 60_000,
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/json',
          'X-API-Token': token.trim(),
        },
        body: JSON.stringify({ ips: parsed.entries }),
      });
      if (!Array.isArray(data?.results)) {
        setError(messages.errors.unavailable);
        return;
      }
      setResponse(data);
    } catch (requestError) {
      setError(requestErrorMessage(requestError, messages, format));
    } finally {
      setLoading(false);
    }
  };

  const downloadCsv = () => {
    if (!response) return;
    const csv = buildIpBatchCsv(response);
    const blobUrl = URL.createObjectURL(
      new Blob([csv], { type: 'text/csv;charset=utf-8' })
    );
    const anchor = document.createElement('a');
    anchor.href = blobUrl;
    anchor.download = `creepjs-ip-batch-${new Date()
      .toISOString()
      .replace(/[:.]/gu, '-')}.csv`;
    anchor.click();
    URL.revokeObjectURL(blobUrl);
    toast.success(t.csv);
  };

  return (
    <section id="batch" className="section-anchor space-y-6">
      <div className="max-w-3xl space-y-3">
        <Badge variant="outline">
          <Layers3 className="h-4 w-4 text-blue-500" />
          {t.badge}
        </Badge>
        <h2 className="text-2xl font-semibold md:text-3xl">{t.title}</h2>
        <p className="text-muted-foreground leading-7">{t.intro}</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <KeyRound className="h-5 w-5 text-blue-500" />
            {t.lookup}
          </CardTitle>
          <CardDescription>{t.privacy}</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={submit} className="space-y-5">
            <div className="space-y-2">
              <label htmlFor="batch-api-token" className="text-sm font-medium">
                {t.token}
              </label>
              <Input
                id="batch-api-token"
                type="password"
                disabled={loading}
                value={token}
                onChange={(event) => setToken(event.target.value)}
                autoComplete="off"
                autoCapitalize="none"
                spellCheck={false}
                placeholder="cfp_…"
                aria-describedby="batch-token-help"
                aria-invalid={token.length > 0 && token.trim().length === 0}
              />
              <p
                id="batch-token-help"
                className="text-muted-foreground text-xs"
              >
                {t.need}{' '}
                <a
                  href="/playground"
                  hrefLang="en"
                  className="text-foreground underline underline-offset-4"
                >
                  {t.playground}
                </a>{' '}
                {t.never}
              </p>
            </div>

            <div className="space-y-2">
              <label htmlFor="batch-ip-list" className="text-sm font-medium">
                {t.addresses}
              </label>
              <Textarea
                id="batch-ip-list"
                disabled={loading}
                value={input}
                onChange={(event) => setInput(event.target.value)}
                className="min-h-40 font-mono"
                placeholder={'8.8.8.8\n1.1.1.1\n2001:4860:4860::8888'}
                autoComplete="off"
                autoCapitalize="none"
                spellCheck={false}
                aria-describedby="batch-input-help batch-input-count"
                aria-invalid={
                  parsed.entries.length > IP_BATCH_MAX_ENTRIES ||
                  parsed.oversizedEntries.length > 0
                }
              />
              <div className="flex flex-wrap justify-between gap-2 text-xs">
                <p id="batch-input-help" className="text-muted-foreground">
                  {t.help}
                </p>
                <p
                  id="batch-input-count"
                  className="text-muted-foreground tabular-nums"
                  aria-live="polite"
                >
                  {interpolate(t.count, {
                    count: parsed.entries.length,
                    unique: parsed.uniqueCount,
                  })}
                </p>
              </div>
            </div>

            {validationErrors.length > 0 &&
              (token.length > 0 || input.length > 0) && (
                <Alert variant="warning">
                  <AlertCircle className="h-4 w-4" />
                  <AlertTitle>{t.check}</AlertTitle>
                  <AlertDescription>
                    <ul className="mt-2 list-disc space-y-1 pl-5">
                      {validationErrors.map((message) => (
                        <li key={message}>{message}</li>
                      ))}
                    </ul>
                  </AlertDescription>
                </Alert>
              )}

            {error && (
              <Alert
                ref={errorAlertRef}
                variant="destructive"
                tabIndex={-1}
                className="outline-none"
              >
                <AlertCircle className="h-4 w-4" />
                <AlertTitle>{t.error}</AlertTitle>
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <Button
                type="submit"
                className="whitespace-normal"
                disabled={loading || validationErrors.length > 0}
              >
                {loading ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <Play className="mr-2 h-4 w-4" />
                )}
                {loading ? t.processing : t.run}
              </Button>
              <p
                role="status"
                aria-live="polite"
                aria-atomic="true"
                className="text-muted-foreground text-sm"
              >
                {loading
                  ? interpolate(t.progress, { count: parsed.uniqueCount })
                  : t.pending}
              </p>
            </div>
          </form>
        </CardContent>
      </Card>

      {response && (
        <Card>
          <CardHeader className="gap-4 sm:flex-row sm:items-start sm:justify-between">
            <div className="space-y-2">
              <CardTitle
                id="batch-results-heading"
                ref={resultsHeadingRef}
                tabIndex={-1}
                className="outline-none"
              >
                {t.results}
              </CardTitle>
              <CardDescription>
                {interpolate(t.summary, {
                  success: response.successCount,
                  failed: response.failedCount,
                  skipped: response.skippedCount,
                  reserved: response.quotaCost,
                })}
              </CardDescription>
            </div>
            <Button
              type="button"
              variant="outline"
              className="whitespace-normal"
              onClick={downloadCsv}
            >
              <Download className="mr-2 h-4 w-4" />
              {t.export}
            </Button>
          </CardHeader>
          <CardContent className="space-y-4">
            {response.aborted && (
              <Alert variant="warning">
                <AlertCircle className="h-4 w-4" />
                <AlertTitle>{t.partial}</AlertTitle>
                <AlertDescription>
                  {batchFailureReason(response.abortedReason, t.reasons)}{' '}
                  {t.stopped}{' '}
                  {response.retryAfter != null &&
                    retryMessage(response.retryAfter, messages, format)}
                </AlertDescription>
              </Alert>
            )}
            <IpBatchResultsTable
              response={response}
              labelledBy="batch-results-heading"
            />
          </CardContent>
        </Card>
      )}
    </section>
  );
}
