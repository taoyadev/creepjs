import en from '@/messages/en/cards.json';
import type { BaselineResponse } from '@/lib/uniqueness-baseline';
import { interpolate, plural } from '@/lib/messages';
import type { FingerprintResult } from '@creepjs/core';
import {
  DataRow,
  FingerprintCollectorCard,
} from '@/components/FingerprintCollectorCard';

export function renderMediaCollectorCard(
  key: string,
  fingerprint: FingerprintResult,
  _baseline?: BaselineResponse | null,
  t = en,
  format = 'en'
) {
  switch (key) {
    case 'audio':
      if (!fingerprint.data.audio) return null;
      return (
        <FingerprintCollectorCard
          key={key}
          techniqueKey={key}
          title={t.fields.audio}
          hash={fingerprint.data.audio.hash}
          timing={fingerprint.timings.audio}
        >
          <DataRow
            label={t.fields.renderedSum}
            value={fingerprint.data.audio.sum}
          />
        </FingerprintCollectorCard>
      );
    case 'media':
      if (!fingerprint.data.media) return null;
      return (
        <FingerprintCollectorCard
          key={key}
          techniqueKey={key}
          title={t.collectors.media}
          hash={plural(
            t.devices,
            fingerprint.data.media.devices.length,
            format
          )}
          timing={fingerprint.timings.media}
        >
          <DataRow
            label={t.fields.audioInput}
            value={fingerprint.data.media.deviceCount.audioInput}
          />
          <DataRow
            label={t.fields.audioOutput}
            value={fingerprint.data.media.deviceCount.audioOutput}
          />
          <DataRow
            label={t.fields.videoInput}
            value={fingerprint.data.media.deviceCount.videoInput}
          />
          <div className="mt-2 border-t pt-2">
            <div className="text-muted-foreground mb-1 text-xs">
              {t.fields.devices}:
            </div>
            <div className="space-y-1">
              {fingerprint.data.media.devices.map((device, i) => (
                <div key={i} className="text-xs">
                  {device.kind}: {device.label || t.fields.noLabel}
                </div>
              ))}
            </div>
          </div>
        </FingerprintCollectorCard>
      );
    case 'voices':
      if (!fingerprint.data.voices) return null;
      return (
        <FingerprintCollectorCard
          key={key}
          techniqueKey={key}
          title={t.collectors.voices}
          hash={plural(t.voices, fingerprint.data.voices.count, format)}
          timing={fingerprint.timings.voices}
          className="md:col-span-2"
        >
          {fingerprint.data.voices.defaultVoice && (
            <div className="mb-2">
              <DataRow
                label={t.fields.defaultVoice}
                value={fingerprint.data.voices.defaultVoice}
              />
            </div>
          )}
          <div className="text-muted-foreground mb-1 text-sm">
            {interpolate(t.fields.availableVoices, {
              count: fingerprint.data.voices.count,
            })}
            :
          </div>
          <div
            className="max-h-48 space-y-2 overflow-y-auto"
            tabIndex={0}
            role="group"
            aria-label={t.fields.voicesLabel}
          >
            {fingerprint.data.voices.voices.map((voice, i) => (
              <div key={i} className="border-b pb-1 text-xs">
                <div className="font-medium">{voice.name}</div>
                <div className="text-muted-foreground">
                  {voice.lang} |{' '}
                  {voice.localService ? t.fields.local : t.fields.remote}
                  {voice.default ? ` | ${t.fields.default}` : ''}
                </div>
              </div>
            ))}
          </div>
        </FingerprintCollectorCard>
      );
    case 'clientRects':
      if (!fingerprint.data.clientRects) return null;
      return (
        <FingerprintCollectorCard
          key={key}
          techniqueKey={key}
          title={t.collectors.clientRects}
          hash={fingerprint.data.clientRects.hash}
          timing={fingerprint.timings.clientRects}
        >
          <div className="text-muted-foreground mb-1 text-sm">
            {t.fields.rects}:
          </div>
          <code className="break-all text-xs">
            {fingerprint.data.clientRects.data.slice(0, 10).join(', ')}
            ...
          </code>
        </FingerprintCollectorCard>
      );
    case 'domRect':
      if (!fingerprint.data.domRect) return null;
      return (
        <FingerprintCollectorCard
          key={key}
          techniqueKey={key}
          title={t.collectors.domRect}
          hash={fingerprint.data.domRect.hash}
          timing={fingerprint.timings.domRect}
        >
          <DataRow
            label={t.fields.domRect}
            value={
              fingerprint.data.domRect.domRectSupport
                ? t.fields.yes
                : t.fields.no
            }
          />
          <DataRow
            label="DOMRectReadOnly"
            value={
              fingerprint.data.domRect.domRectReadOnlySupport
                ? t.fields.yes
                : t.fields.no
            }
          />
          <DataRow
            label={t.fields.rangeRect}
            value={
              fingerprint.data.domRect.rangeRectSupport
                ? t.fields.yes
                : t.fields.no
            }
          />
          <div className="text-muted-foreground mt-2 text-sm">
            {t.fields.measurements}:
          </div>
          <code className="break-all text-xs">
            {fingerprint.data.domRect.measurements.slice(0, 6).join(', ')}
            ...
          </code>
        </FingerprintCollectorCard>
      );
    default:
      return null;
  }
}
