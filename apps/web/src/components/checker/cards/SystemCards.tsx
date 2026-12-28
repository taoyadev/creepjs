import en from '@/messages/en/cards.json';
import { interpolate, plural } from '@/lib/messages';
import type { FingerprintResult } from '@creepjs/core';
import {
  formatBaselineInsight,
  getBaselineEstimate,
  type BaselineResponse,
} from '@/lib/uniqueness-baseline';
import {
  DataRow,
  FingerprintCollectorCard,
  RiskBadge,
} from '@/components/FingerprintCollectorCard';

export function renderSystemCollectorCard(
  key: string,
  fingerprint: FingerprintResult,
  baseline?: BaselineResponse | null,
  t = en,
  format = 'en'
) {
  switch (key) {
    case 'navigator':
      if (!fingerprint.data.navigator) return null;
      return (
        <FingerprintCollectorCard
          key={key}
          techniqueKey={key}
          title={t.collectors.navigator}
          timing={fingerprint.timings.navigator}
          className="md:col-span-2"
        >
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-1">
              <DataRow
                label={t.collectors.platform}
                value={fingerprint.data.navigator.platform}
              />
              <DataRow
                label={t.fields.language}
                value={fingerprint.data.navigator.language}
              />
              {fingerprint.data.languages && (
                <DataRow
                  label={t.collectors.languages}
                  value={
                    Array.isArray(fingerprint.data.languages)
                      ? fingerprint.data.languages.flat().join(', ')
                      : String(fingerprint.data.languages)
                  }
                />
              )}
              {fingerprint.data.hardwareConcurrency != null && (
                <DataRow
                  label={t.collectors.hardwareConcurrency}
                  value={plural(
                    t.cores,
                    fingerprint.data.hardwareConcurrency,
                    format
                  )}
                />
              )}
              {fingerprint.data.deviceMemory != null && (
                <DataRow
                  label={t.collectors.deviceMemory}
                  value={interpolate(t.fields.memory, {
                    value: fingerprint.data.deviceMemory,
                  })}
                />
              )}
              {fingerprint.data.touchSupport?.maxTouchPoints !== undefined && (
                <DataRow
                  label={t.fields.maxTouch}
                  value={String(fingerprint.data.touchSupport.maxTouchPoints)}
                />
              )}
            </div>
            <div className="space-y-1">
              <DataRow
                label={t.fields.cookies}
                value={
                  fingerprint.data.navigator.cookieEnabled
                    ? t.fields.yes
                    : t.fields.no
                }
              />
              <DataRow
                label="DNT"
                value={fingerprint.data.navigator.doNotTrack || 'null'}
              />
              <DataRow
                label={t.fields.online}
                value={
                  fingerprint.data.navigator.onLine ? t.fields.yes : t.fields.no
                }
              />
              {fingerprint.data.navigator.webdriver !== undefined && (
                <DataRow
                  label="Webdriver"
                  value={
                    fingerprint.data.navigator.webdriver ? (
                      <RiskBadge level="high" label={t.fields.detected} />
                    ) : (
                      <RiskBadge level="low" label={t.fields.notDetected} />
                    )
                  }
                />
              )}
              {fingerprint.data.pdfViewerEnabled !== undefined && (
                <DataRow
                  label={t.collectors.pdfViewerEnabled}
                  value={
                    fingerprint.data.pdfViewerEnabled
                      ? t.fields.yes
                      : t.fields.no
                  }
                />
              )}
            </div>
          </div>
          <div className="mt-2 border-t pt-2">
            <div className="text-muted-foreground mb-1 text-xs">
              {t.fields.userAgent}:
            </div>
            <code className="break-all text-xs">
              {fingerprint.data.navigator.userAgent}
            </code>
          </div>
        </FingerprintCollectorCard>
      );
    case 'screen':
      if (!fingerprint.data.screen) return null;
      return (
        <FingerprintCollectorCard
          key={key}
          techniqueKey={key}
          title={t.collectors.screen}
          timing={fingerprint.timings.screen}
          insight={formatBaselineInsight(
            getBaselineEstimate(baseline, 'screen'),
            baseline?.kAnonThreshold,
            baseline?.totalSamples,
            t.insight,
            format
          )}
        >
          <DataRow
            label={t.fields.resolution}
            value={`${fingerprint.data.screen.width} × ${fingerprint.data.screen.height}`}
          />
          <DataRow
            label={t.fields.available}
            value={`${fingerprint.data.screen.availWidth} × ${fingerprint.data.screen.availHeight}`}
          />
          <DataRow
            label={t.collectors.colorDepth}
            value={interpolate(t.fields.bits, {
              value: fingerprint.data.screen.colorDepth,
            })}
          />
          <DataRow
            label={t.fields.pixelDepth}
            value={interpolate(t.fields.bits, {
              value: fingerprint.data.screen.pixelDepth,
            })}
          />
          <DataRow
            label={t.fields.ratio}
            value={fingerprint.data.screen.devicePixelRatio}
          />
        </FingerprintCollectorCard>
      );
    case 'fonts':
      if (!fingerprint.data.fonts) return null;
      return (
        <FingerprintCollectorCard
          key={key}
          techniqueKey={key}
          title={t.collectors.fonts}
          hash={interpolate(t.fields.fontCount, {
            count: fingerprint.data.fonts.count,
          })}
          timing={fingerprint.timings.fonts}
          className="md:col-span-2"
          insight={formatBaselineInsight(
            getBaselineEstimate(baseline, 'fonts'),
            baseline?.kAnonThreshold,
            baseline?.totalSamples,
            t.insight,
            format
          )}
        >
          <div className="text-muted-foreground mb-2 text-sm">
            {interpolate(t.fields.detectedFonts, {
              count: fingerprint.data.fonts.count,
            })}
            :
          </div>
          <div
            className="flex max-h-48 flex-wrap gap-2 overflow-y-auto"
            tabIndex={0}
            role="group"
            aria-label={t.fields.fontsLabel}
          >
            {fingerprint.data.fonts.available.map((font) => (
              <span key={font} className="bg-muted rounded px-2 py-1 text-xs">
                {font}
              </span>
            ))}
          </div>
        </FingerprintCollectorCard>
      );
    case 'math':
      if (!fingerprint.data.math) return null;
      return (
        <FingerprintCollectorCard
          key={key}
          techniqueKey={key}
          title={t.collectors.math}
          hash={fingerprint.data.math.hash}
          timing={fingerprint.timings.math}
        >
          <div className="text-muted-foreground mb-1 text-sm">
            {t.fields.constants}:
          </div>
          <div className="grid gap-x-4 gap-y-1 text-xs sm:grid-cols-2">
            {Object.entries(fingerprint.data.math.constants).map(
              ([key, value]) => (
                <div key={key} className="flex justify-between gap-1">
                  <span className="text-muted-foreground">{key}:</span>
                  <code>{value.toFixed(10)}</code>
                </div>
              )
            )}
          </div>
        </FingerprintCollectorCard>
      );
    case 'htmlElement':
      if (!fingerprint.data.htmlElement) return null;
      return (
        <FingerprintCollectorCard
          key={key}
          techniqueKey={key}
          title={t.collectors.htmlElement}
          hash={fingerprint.data.htmlElement.hash}
          timing={fingerprint.timings.htmlElement}
        >
          <DataRow
            label={t.fields.prototypeProps}
            value={fingerprint.data.htmlElement.prototypePropsCount}
          />
          <DataRow
            label="Shadow DOM"
            value={
              fingerprint.data.htmlElement.shadowDOMSupport
                ? t.fields.supported
                : t.fields.unsupported
            }
          />
          <DataRow
            label={t.fields.customElements}
            value={
              fingerprint.data.htmlElement.customElementsSupport
                ? t.fields.supported
                : t.fields.unsupported
            }
          />
          <DataRow
            label={t.fields.methodCount}
            value={fingerprint.data.htmlElement.methods.length}
          />
        </FingerprintCollectorCard>
      );
    default:
      return null;
  }
}
