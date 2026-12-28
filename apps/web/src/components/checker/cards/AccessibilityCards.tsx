import en from '@/messages/en/cards.json';
import type { BaselineResponse } from '@/lib/uniqueness-baseline';
import { interpolate } from '@/lib/messages';
import type { FingerprintResult } from '@creepjs/core';
import {
  DataRow,
  FingerprintCollectorCard,
} from '@/components/FingerprintCollectorCard';

export function renderAccessibilityCollectorCard(
  key: string,
  fingerprint: FingerprintResult,
  _baseline?: BaselineResponse | null,
  t = en
) {
  switch (key) {
    case 'accessibilityPreferences':
      if (
        !(
          fingerprint.data.colorGamut ||
          fingerprint.data.contrast ||
          fingerprint.data.forcedColors ||
          fingerprint.data.reducedMotion ||
          fingerprint.data.reducedTransparency ||
          fingerprint.data.hdr ||
          typeof fingerprint.data.monochrome === 'number'
        )
      ) {
        return null;
      }
      return (
        <FingerprintCollectorCard
          key={key}
          techniqueKey={key}
          title={t.collectors.accessibilityPreferences}
          className="md:col-span-2"
          timing={
            fingerprint.timings.colorGamut ??
            fingerprint.timings.contrast ??
            fingerprint.timings.forcedColors ??
            fingerprint.timings.reducedMotion ??
            fingerprint.timings.reducedTransparency ??
            fingerprint.timings.hdr ??
            fingerprint.timings.monochrome
          }
        >
          {fingerprint.data.colorGamut && (
            <DataRow
              label={t.collectors.colorGamut}
              value={fingerprint.data.colorGamut.toUpperCase()}
            />
          )}
          {fingerprint.data.contrast && (
            <DataRow
              label={t.collectors.contrast}
              value={fingerprint.data.contrast}
            />
          )}
          {typeof fingerprint.data.monochrome === 'number' && (
            <DataRow
              label={t.fields.monoDepth}
              value={fingerprint.data.monochrome}
            />
          )}
          {fingerprint.data.forcedColors && (
            <DataRow
              label={t.collectors.forcedColors}
              value={
                fingerprint.data.forcedColors.active
                  ? t.fields.enabled
                  : t.fields.disabled
              }
            />
          )}
          {fingerprint.data.reducedMotion && (
            <DataRow
              label={t.collectors.reducedMotion}
              value={fingerprint.data.reducedMotion}
            />
          )}
          {fingerprint.data.reducedTransparency && (
            <DataRow
              label={t.collectors.reducedTransparency}
              value={fingerprint.data.reducedTransparency}
            />
          )}
          {fingerprint.data.hdr && (
            <DataRow
              label={t.fields.range}
              value={fingerprint.data.hdr.toUpperCase()}
            />
          )}
        </FingerprintCollectorCard>
      );
    case 'audioBaseLatency':
      if (!fingerprint.data.audioBaseLatency) return null;
      return (
        <FingerprintCollectorCard
          key={key}
          techniqueKey={key}
          title={t.collectors.audioBaseLatency}
          timing={fingerprint.timings.audioBaseLatency}
        >
          <DataRow
            label={t.fields.supported}
            value={
              fingerprint.data.audioBaseLatency.supported
                ? t.fields.yes
                : t.fields.no
            }
          />
          {fingerprint.data.audioBaseLatency.baseLatency !== undefined && (
            <DataRow
              label={t.fields.baseLatency}
              value={interpolate(t.fields.seconds, {
                value: fingerprint.data.audioBaseLatency.baseLatency.toFixed(4),
              })}
            />
          )}
          {fingerprint.data.audioBaseLatency.outputLatency !== undefined && (
            <DataRow
              label={t.fields.outputLatency}
              value={interpolate(t.fields.seconds, {
                value:
                  fingerprint.data.audioBaseLatency.outputLatency.toFixed(4),
              })}
            />
          )}
          {fingerprint.data.audioBaseLatency.sampleRate != null && (
            <DataRow
              label={t.fields.sampleRate}
              value={interpolate(t.fields.hertz, {
                value: fingerprint.data.audioBaseLatency.sampleRate,
              })}
            />
          )}
        </FingerprintCollectorCard>
      );
    case 'applePay':
      if (!fingerprint.data.applePay) return null;
      return (
        <FingerprintCollectorCard
          key={key}
          techniqueKey={key}
          title={t.fields.applePay}
          timing={fingerprint.timings.applePay}
        >
          <DataRow
            label={t.fields.apiAvailable}
            value={
              fingerprint.data.applePay.isSupported ? t.fields.yes : t.fields.no
            }
          />
          {fingerprint.data.applePay.canMakePayments !== undefined && (
            <DataRow
              label={t.fields.payments}
              value={
                fingerprint.data.applePay.canMakePayments
                  ? t.fields.yes
                  : t.fields.no
              }
            />
          )}
          {fingerprint.data.applePay.supportedVersions && (
            <DataRow
              label={t.fields.versions}
              value={fingerprint.data.applePay.supportedVersions.join(', ')}
            />
          )}
        </FingerprintCollectorCard>
      );
    default:
      return null;
  }
}
