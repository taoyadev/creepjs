'use client';

import React from 'react';
import { useLocale, useMessages } from '@/lib/i18n';
import { interpolate, plural } from '@/lib/messages';
import en from '@/messages/en/history.json';
import type { HistoryRecord } from './FingerprintHistory';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import type { FingerprintResult } from '@creepjs/core';
import { Download, FileJson, FileSpreadsheet, Info } from 'lucide-react';
import { toast } from 'sonner';
import { signalJson } from '@/lib/signal-result';
import type { OwnIpSummary } from '@/lib/own-ip';
import {
  buildNetworkCsvRows,
  buildNetworkExportSummary,
} from '@/lib/report-network-export';

export interface ExportReportProps {
  result: FingerprintResult;
  ipSummary?: OwnIpSummary;
  history?: readonly HistoryRecord[];
}

function download(content: string, name: string, type: string) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const link = document.createElement('a');
  try {
    link.href = url;
    link.download = name;
    document.body.appendChild(link);
    link.click();
  } finally {
    link.remove();
    URL.revokeObjectURL(url);
  }
}

// Document keys, CSV column names and enum values are the file contract.
// Localize the instructions and feedback, never the report payload.
export function reportJson(
  result: FingerprintResult,
  ipSummary?: OwnIpSummary
) {
  const exportData = {
    metadata: {
      exportDate: new Date().toISOString(),
      version: '1.0.0',
      source: 'CreepJS',
    },
    fingerprint: {
      id: result.fingerprintId,
      timestamp: result.timestamp,
      confidence: result.confidence,
    },
    networkTrust: ipSummary ? buildNetworkExportSummary(ipSummary) : undefined,
    collectors: result.data,
    performance: {
      timings: result.timings,
      totalTime: result.timings.total,
    },
    lies: result.data.lies,
  };

  return signalJson(exportData);
}

export function reportCsv(result: FingerprintResult, ipSummary?: OwnIpSummary) {
  // Create CSV with flattened data structure
  const rows: string[][] = [
    ['Category', 'Field', 'Value'],
    ['', '', ''], // Empty row for readability
    ['Basic Info', 'Fingerprint ID', result.fingerprintId],
    ['Basic Info', 'Timestamp', new Date(result.timestamp).toISOString()],
    ['Basic Info', 'Coverage', `${(result.confidence * 100).toFixed(2)}%`],
    ['', '', ''],
  ];

  if (ipSummary) {
    rows.push(...buildNetworkCsvRows(ipSummary));
  }

  // Canvas
  if (result.data.canvas) {
    rows.push(['Canvas', 'Hash', result.data.canvas.hash || 'N/A']);
    rows.push(['Canvas', 'Detected', result.data.canvas.hash ? 'Yes' : 'No']);
    rows.push(['', '', '']);
  }

  // WebGL
  if (result.data.webgl) {
    rows.push(['WebGL', 'Vendor', result.data.webgl.vendor || 'N/A']);
    rows.push(['WebGL', 'Renderer', result.data.webgl.renderer || 'N/A']);
    rows.push(['WebGL', 'Version', result.data.webgl.version || 'N/A']);
    rows.push([
      'WebGL',
      'Shading Language',
      result.data.webgl.shadingLanguageVersion || 'N/A',
    ]);
    if (result.data.webgl.unmaskedRenderer) {
      rows.push([
        'WebGL',
        'Unmasked Renderer',
        result.data.webgl.unmaskedRenderer,
      ]);
    }
    rows.push(['', '', '']);
  }

  // Navigator
  if (result.data.navigator) {
    rows.push([
      'Navigator',
      'User Agent',
      result.data.navigator.userAgent || 'N/A',
    ]);
    rows.push([
      'Navigator',
      'Platform',
      result.data.navigator.platform || 'N/A',
    ]);
    rows.push([
      'Navigator',
      'Language',
      result.data.navigator.language || 'N/A',
    ]);
  }
  if (result.data.languages) {
    rows.push([
      'Navigator',
      'Languages',
      result.data.languages.flat().join(', '),
    ]);
  }
  if (result.data.hardwareConcurrency != null) {
    rows.push([
      'System',
      'Hardware Concurrency',
      result.data.hardwareConcurrency.toString(),
    ]);
  }
  if (result.data.touchSupport?.maxTouchPoints != null) {
    rows.push([
      'System',
      'Max Touch Points',
      result.data.touchSupport.maxTouchPoints.toString(),
    ]);
  }
  if (
    result.data.navigator ||
    result.data.languages ||
    result.data.hardwareConcurrency != null ||
    result.data.touchSupport
  )
    rows.push(['', '', '']);

  // Screen
  if (result.data.screen) {
    rows.push([
      'Screen',
      'Resolution',
      `${result.data.screen.width}x${result.data.screen.height}`,
    ]);
    rows.push([
      'Screen',
      'Available Resolution',
      `${result.data.screen.availWidth}x${result.data.screen.availHeight}`,
    ]);
    rows.push([
      'Screen',
      'Color Depth',
      `${result.data.screen.colorDepth} bits`,
    ]);
    rows.push([
      'Screen',
      'Pixel Depth',
      `${result.data.screen.pixelDepth} bits`,
    ]);
    rows.push(['', '', '']);
  }

  // Fonts
  if (result.data.fonts) {
    rows.push(['Fonts', 'Detected Count', result.data.fonts.count.toString()]);
    if (result.data.fonts.available && result.data.fonts.available.length > 0) {
      rows.push([
        'Fonts',
        'Sample (First 10)',
        result.data.fonts.available.slice(0, 10).join(', '),
      ]);
    }
    rows.push(['', '', '']);
  }

  // Audio
  if (result.data.audio) {
    rows.push(['Audio', 'Hash', result.data.audio.hash || 'N/A']);
    rows.push([
      'Audio',
      'Rendered Sum',
      result.data.audio.sum?.toString() || 'N/A',
    ]);
    rows.push(['', '', '']);
  }

  // Timezone
  if (result.data.timezone) {
    rows.push(['Timezone', 'Timezone', result.data.timezone.timezone || 'N/A']);
    rows.push([
      'Timezone',
      'Offset',
      result.data.timezone.timezoneOffset?.toString() || 'N/A',
    ]);
    rows.push(['Timezone', 'Locale', result.data.timezone.locale || 'N/A']);
    rows.push(['', '', '']);
  }

  // Media Devices
  if (result.data.media) {
    rows.push([
      'Media Devices',
      'Audio Inputs',
      result.data.media.deviceCount.audioInput.toString(),
    ]);
    rows.push([
      'Media Devices',
      'Video Inputs',
      result.data.media.deviceCount.videoInput.toString(),
    ]);
    rows.push([
      'Media Devices',
      'Audio Outputs',
      result.data.media.deviceCount.audioOutput.toString(),
    ]);
    rows.push(['', '', '']);
  }

  // WebRTC
  if (result.data.webrtc) {
    rows.push(['WebRTC', 'Hash', result.data.webrtc.hash || 'N/A']);
    rows.push([
      'WebRTC',
      'IPv4 Candidates',
      result.data.webrtc.candidates?.ipv4?.length.toString() ?? 'N/A',
    ]);
    rows.push([
      'WebRTC',
      'IPv6 Candidates',
      result.data.webrtc.candidates?.ipv6?.length.toString() ?? 'N/A',
    ]);
    if (
      result.data.webrtc.candidates?.ipv4 &&
      result.data.webrtc.candidates.ipv4.length > 0
    ) {
      rows.push([
        'WebRTC',
        'Sample IPv4',
        result.data.webrtc.candidates.ipv4[0],
      ]);
    }
    rows.push(['', '', '']);
  }

  // CSS
  if (result.data.css) {
    rows.push(['CSS', 'Hash', result.data.css.hash || 'N/A']);
    rows.push([
      'CSS',
      'System Fonts',
      Object.keys(result.data.css.systemFonts).length.toString(),
    ]);
    rows.push([
      'CSS',
      'Computed Styles',
      Object.keys(result.data.css.styles).length.toString(),
    ]);
    rows.push(['', '', '']);
  }

  // Date/Time Locale
  if (
    result.data.dateTimeLocale &&
    typeof result.data.dateTimeLocale === 'string'
  ) {
    rows.push(['Locale', 'Date/Time Locale', result.data.dateTimeLocale]);
    rows.push(['', '', '']);
  }

  // Lies Detection
  if (result.data.lies) {
    rows.push([
      'Lies Detection',
      'Total Lies',
      result.data.lies.liesCount?.toString() ?? 'N/A',
    ]);
    rows.push([
      'Lies Detection',
      'Trust Score',
      result.data.lies.trustScore?.toString() || 'N/A',
    ]);
    if (
      result.data.lies.inconsistencies &&
      result.data.lies.inconsistencies.length > 0
    ) {
      result.data.lies.inconsistencies.forEach((inconsistency, index) => {
        rows.push(['Lies Detection', `Issue ${index + 1}`, inconsistency]);
      });
    }
    rows.push(['', '', '']);
  }

  // Performance
  rows.push([
    'Performance',
    'Total Time',
    result.timings.total === undefined
      ? 'N/A'
      : `${result.timings.total.toFixed(2)}ms`,
  ]);
  if (result.timings.canvas !== undefined) {
    rows.push([
      'Performance',
      'Canvas Time',
      `${result.timings.canvas.toFixed(2)}ms`,
    ]);
  }
  if (result.timings.webgl !== undefined) {
    rows.push([
      'Performance',
      'WebGL Time',
      `${result.timings.webgl.toFixed(2)}ms`,
    ]);
  }
  if (result.timings.navigator !== undefined) {
    rows.push([
      'Performance',
      'Navigator Time',
      `${result.timings.navigator.toFixed(2)}ms`,
    ]);
  }
  if (result.timings.screen !== undefined) {
    rows.push([
      'Performance',
      'Screen Time',
      `${result.timings.screen.toFixed(2)}ms`,
    ]);
  }
  if (result.timings.fonts !== undefined) {
    rows.push([
      'Performance',
      'Fonts Time',
      `${result.timings.fonts.toFixed(2)}ms`,
    ]);
  }
  if (result.timings.audio !== undefined) {
    rows.push([
      'Performance',
      'Audio Time',
      `${result.timings.audio.toFixed(2)}ms`,
    ]);
  }

  // Convert to CSV string
  return rows
    .map((row) =>
      row
        .map((cell) => {
          // Escape quotes and wrap in quotes if contains comma, newline, or quote
          const cellStr = String(cell);
          if (
            cellStr.includes(',') ||
            cellStr.includes('\n') ||
            cellStr.includes('"')
          ) {
            return `"${cellStr.replace(/"/g, '""')}"`;
          }
          return cellStr;
        })
        .join(',')
    )
    .join('\n');
}

export function historyJson(history: readonly HistoryRecord[]) {
  return signalJson({
    metadata: {
      exportDate: new Date().toISOString(),
      version: '1.0.0',
      source: 'CreepJS',
      recordCount: history.length,
    },
    history: [...history].sort((a, b) => a.timestamp - b.timestamp),
  });
}

export function ExportReport({
  result,
  ipSummary,
  history = [],
}: ExportReportProps) {
  const { format } = useLocale();
  const t = useMessages('history', en);
  function exportReport(kind: 'JSON' | 'CSV') {
    try {
      const name = `creepjs-fingerprint-${result.fingerprintId}-${Date.now()}.${kind.toLowerCase()}`;
      if (kind === 'JSON')
        download(reportJson(result, ipSummary), name, 'application/json');
      else
        download(reportCsv(result, ipSummary), name, 'text/csv;charset=utf-8;');
      toast.success(interpolate(t.downloaded, { format: kind }), {
        description: interpolate(t.file, { name }),
      });
    } catch {
      toast.error(interpolate(t.failed, { format: kind }), {
        description: t.retryExport,
      });
    }
  }

  function exportHistory() {
    if (!history.length) {
      toast.warning(t.noHistory, { description: t.empty });
      return;
    }
    try {
      download(
        historyJson(history),
        `creepjs-history-${Date.now()}.json`,
        'application/json'
      );
      toast.success(t.historySuccess, {
        description: plural(t.exported, history.length, format),
      });
    } catch {
      toast.error(t.failedHistory, { description: t.retryExport });
    }
  }
  return (
    <Card className="min-w-0 [overflow-wrap:anywhere]">
      <CardHeader>
        <CardTitle as="h2" className="flex items-center gap-2">
          <Download className="h-5 w-5" />
          {t.exportTitle}
        </CardTitle>
        <CardDescription>{t.exportIntro}</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-6">
          {/* Export Options */}
          <div className="grid gap-4 md:grid-cols-3">
            {/* JSON Export */}
            <div className="bg-muted/50 min-w-0 space-y-3 rounded-lg p-4 [overflow-wrap:anywhere]">
              <div className="flex items-center gap-2">
                <FileJson className="h-5 w-5 text-blue-500" />
                <h3 className="font-semibold">{t.jsonTitle}</h3>
              </div>
              <p className="text-muted-foreground text-sm">{t.jsonIntro}</p>
              <Button
                onClick={() => exportReport('JSON')}
                className="w-full whitespace-normal"
                variant="outline"
              >
                <FileJson className="mr-2 h-4 w-4" />
                {t.jsonDownload}
              </Button>
            </div>

            {/* CSV Export */}
            <div className="bg-muted/50 min-w-0 space-y-3 rounded-lg p-4 [overflow-wrap:anywhere]">
              <div className="flex items-center gap-2">
                <FileSpreadsheet className="h-5 w-5 text-green-500" />
                <h3 className="font-semibold">{t.csvTitle}</h3>
              </div>
              <p className="text-muted-foreground text-sm">{t.csvIntro}</p>
              <Button
                onClick={() => exportReport('CSV')}
                className="w-full whitespace-normal"
                variant="outline"
              >
                <FileSpreadsheet className="mr-2 h-4 w-4" />
                {t.csvDownload}
              </Button>
            </div>

            {/* History Export */}
            <div className="bg-muted/50 min-w-0 space-y-3 rounded-lg p-4 [overflow-wrap:anywhere]">
              <div className="flex items-center gap-2">
                <Download className="h-5 w-5 text-purple-500" />
                <h3 className="font-semibold">{t.historyTitle}</h3>
              </div>
              <p className="text-muted-foreground text-sm">{t.historyIntro}</p>
              <Button
                onClick={exportHistory}
                className="w-full whitespace-normal"
                variant="outline"
              >
                <Download className="mr-2 h-4 w-4" />
                {t.historyDownload}
              </Button>
            </div>
          </div>

          {/* Information Note */}
          <div className="flex items-start gap-3 rounded-lg border border-blue-500/20 bg-blue-500/10 p-4">
            <Info className="mt-0.5 h-5 w-5 flex-shrink-0 text-blue-500" />
            <div className="space-y-1 text-sm">
              <p className="font-medium">{t.about}</p>
              <ul className="text-muted-foreground list-inside list-disc space-y-1">
                <li>{t.local}</li>
                <li>{t.network}</li>
                <li>{t.historyScope}</li>
              </ul>
            </div>
          </div>

          {/* Data Structure Info */}
          <div className="space-y-3">
            <h3 className="text-sm font-semibold">{t.structure}</h3>
            <div className="bg-muted/50 rounded-lg p-4">
              <pre
                className="overflow-x-auto font-mono text-xs"
                tabIndex={0}
                aria-label={t.structure}
                dir="ltr"
                lang="en"
              >
                {`{
  "metadata": {
    "exportDate": "ISO timestamp",
    "version": "1.0.0",
    "source": "CreepJS"
  },
  "fingerprint": {
    "id": "unique fingerprint ID",
    "timestamp": "collection timestamp",
    "confidence": "0.0 - 1.0"
  },
  "collectors": {
    "canvas": { ... },
    "webgl": { ... },
    "navigator": { ... },
    // ... all other collectors
  },
  "performance": {
    "timings": { ... },
    "totalTime": "milliseconds"
  },
  "lies": { ... }
}`}
              </pre>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
