import React from 'react';
import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import type { FingerprintResult } from '@creepjs/core';
import {
  FingerprintHistory,
  historyRecord,
  newestScans,
} from './FingerprintHistory';
import { FingerprintComparison } from './FingerprintComparison';
import {
  ExportReport,
  reportCsv,
  reportJson,
  historyJson,
} from './ExportReport';
import { MessagesProvider } from '@/lib/i18n';
import zh from '@/messages/zh/history.json';
import ru from '@/messages/ru/history.json';

const scan: FingerprintResult = {
  fingerprintId: 'example',
  timestamp: 123,
  confidence: 0.5,
  coverage: { ratio: 0.5, successful: 1, failed: 1, skipped: 0 },
  timings: { total: 0, canvas: 0 },
  collectors: {},
  data: {
    canvas: { hash: 'canvas-example' },
    fonts: { count: 0, available: [] },
    cookiesEnabled: false,
    touchSupport: { maxTouchPoints: 0, touchEvent: false, touchStart: false },
  },
};

describe('checker scan history', () => {
  it('starts in memory with explicit saving and a selectable current scan', () => {
    const html = renderToStaticMarkup(
      <FingerprintHistory currentResult={scan} />
    );
    expect(html).toContain('Enable saving');
    expect(html).toContain('Select fingerprint record 1 for comparison');
    expect(html).toContain('Compare latest two');
    expect(html).not.toContain('Disable saving');
  });

  it.each([
    ['zh', zh],
    ['ru', ru],
  ] as const)(
    'renders the complete %s history and export controls',
    (locale, t) => {
      const html = renderToStaticMarkup(
        <MessagesProvider locale={locale} messages={{ history: t }}>
          <FingerprintHistory currentResult={scan} />
          <FingerprintComparison
            fingerprint1={scan}
            fingerprint2={{ ...scan, timestamp: 456 }}
            onClose={() => undefined}
          />
          <ExportReport result={scan} history={[historyRecord(scan)]} />
        </MessagesProvider>
      );
      for (const text of [
        t.enable,
        t.latest,
        t.clear,
        t.close,
        t.older,
        t.newer,
        t.sameSignals,
        t.jsonDownload,
        t.csvDownload,
        t.historyDownload,
        t.structure,
      ])
        expect(html).toContain(text);
      expect(html).not.toContain('Enable saving');
      expect(html).not.toContain('Download History');
    }
  );

  it('keeps repeated IDs at different times, deduplicates rendering replays and bounds memory', () => {
    const scans = Array.from({ length: 55 }, (_, timestamp) =>
      historyRecord({ ...scan, timestamp })
    );
    const list = newestScans([...scans, scans[54]]);
    expect(list).toHaveLength(50);
    expect(list[0].id).toBe('example-54');
    expect(list[1].id).toBe('example-53');
    expect(list[49].id).toBe('example-5');
  });

  it('keeps zero and false distinct from missing readings in the comparison', () => {
    const html = renderToStaticMarkup(
      <FingerprintComparison
        fingerprint1={{ ...scan, timestamp: 1, data: {}, timings: {} }}
        fingerprint2={scan}
        onClose={() => undefined}
      />
    );
    expect(html).toContain('Not returned');
    expect(html).toContain('>0 ms<');
    expect(html).toContain('>Disabled<');
    expect(html).toContain('Maximum touch points');
    expect(html).toContain('Detected Count');
  });

  it('exports the visible sanitized records in stored order without reading browser storage', () => {
    const media = {
      deviceCount: { audioInput: 1, audioOutput: 0, videoInput: 0 },
      devices: [
        {
          kind: 'audioinput',
          label: 'Private microphone',
          groupId: 'private-group',
        },
      ],
    };
    const entry = historyRecord({
      ...scan,
      data: { media },
      collectors: { media: { status: 'success', duration: 0, value: media } },
    });
    const content = historyJson([
      entry,
      historyRecord({ ...scan, timestamp: 1 }),
    ]);
    expect(content).not.toContain('Private microphone');
    expect(content).not.toContain('private-group');
    expect(JSON.parse(content)).toMatchObject({
      metadata: { recordCount: 2 },
      history: [{ id: 'example-1' }, { id: 'example-123' }],
    });
    expect(media.devices[0].label).toBe('Private microphone');
  });

  it('preserves machine keys, zeroes, missing times and optional network context', () => {
    const network = { ip: '203.0.113.1', risk: { score: 0, highRisk: false } };
    expect(JSON.parse(reportJson(scan, network))).toMatchObject({
      fingerprint: { id: 'example', timestamp: 123, confidence: 0.5 },
      networkTrust: network,
      collectors: { cookiesEnabled: false },
      performance: { totalTime: 0 },
    });
    expect(reportJson(scan)).not.toContain('networkTrust');
    const csv = reportCsv(scan, network);
    expect(csv).toContain('Category,Field,Value');
    expect(csv).toContain('Network Trust,Risk Score,0');
    expect(csv).toContain('Fonts,Detected Count,0');
    expect(csv).toContain('Performance,Total Time,0.00ms');
    expect(csv).toContain('System,Max Touch Points,0');
    expect(reportCsv({ ...scan, timings: {} })).toContain(
      'Performance,Total Time,N/A'
    );
  });
});
