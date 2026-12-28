import React from 'react';
import { Badge } from '@/components/ui/badge';
import { useMessages } from '@/lib/i18n';
import en from '@/messages/en/ip.json';
import {
  batchFailureReason,
  type IpBatchResponse,
  type IpBatchRow,
} from '@/lib/ip-batch';

interface IpBatchResultsTableProps {
  response: IpBatchResponse;
  labelledBy: string;
}

function statusBadge(row: IpBatchRow, t: typeof en.batch) {
  if (row.ok) return <Badge variant="success">{t.success}</Badge>;
  if (row.outcome === 'skipped') {
    return <Badge variant="warning">{t.skipped}</Badge>;
  }
  if (row.outcome === 'invalid') {
    return <Badge variant="outline">{t.invalid}</Badge>;
  }
  return <Badge variant="destructive">{t.failed}</Badge>;
}

export function IpBatchResultsTable({
  response,
  labelledBy,
}: IpBatchResultsTableProps) {
  const messages = useMessages('ip', en);
  const t = messages.batch;
  return (
    <div
      role="region"
      aria-labelledby={labelledBy}
      tabIndex={0}
      className="focus-visible:ring-ring max-w-full overflow-x-auto rounded-md border outline-none focus-visible:ring-2 focus-visible:ring-offset-2"
    >
      <table className="w-full min-w-[860px] border-collapse text-start text-sm">
        <caption className="sr-only">{t.caption}</caption>
        <thead className="bg-muted/50">
          <tr>
            <th scope="col" className="px-4 py-3 font-medium">
              {messages.address}
            </th>
            <th scope="col" className="px-4 py-3 font-medium">
              {t.status}
            </th>
            <th scope="col" className="px-4 py-3 font-medium">
              {t.risk}
            </th>
            <th scope="col" className="px-4 py-3 font-medium">
              {t.network}
            </th>
            <th scope="col" className="px-4 py-3 font-medium">
              {t.location}
            </th>
            <th scope="col" className="px-4 py-3 font-medium">
              {t.details}
            </th>
          </tr>
        </thead>
        <tbody>
          {response.results.map((row) => (
            <tr
              key={row.ip}
              className="border-t align-top"
              data-outcome={row.outcome}
            >
              <th
                scope="row"
                className="max-w-56 break-all px-4 py-3 font-mono font-medium"
              >
                {row.ip}
              </th>
              <td className="px-4 py-3">{statusBadge(row, t)}</td>
              <td className="px-4 py-3">
                {row.ok ? (
                  <span>
                    {row.data.score?.risk_score ?? '—'}
                    {row.data.score?.band ? ` · ${row.data.score.band}` : ''}
                  </span>
                ) : (
                  '—'
                )}
              </td>
              <td className="max-w-56 break-words px-4 py-3">
                {row.ok
                  ? (row.data.network?.org ??
                    row.data.network?.owner ??
                    row.data.network?.asn ??
                    t.unknown)
                  : '—'}
              </td>
              <td className="max-w-52 break-words px-4 py-3">
                {row.ok
                  ? [
                      row.data.location?.city,
                      row.data.location?.region,
                      row.data.location?.country_code,
                    ]
                      .filter(Boolean)
                      .join(', ') || t.unknown
                  : '—'}
              </td>
              <td className="max-w-72 break-words px-4 py-3">
                {row.ok
                  ? `${row.cached ? t.cache : t.fresh} · ${
                      row.data.score?.verdict ?? t.noVerdict
                    }`
                  : row.outcome === 'invalid'
                    ? t.invalidInfo
                    : row.outcome === 'skipped' &&
                        response.abortedReason !== 'capacity'
                      ? t.skippedInfo
                      : batchFailureReason(response.abortedReason, t.reasons)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
