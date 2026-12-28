import en from '@/messages/en/cards.json';
import type { FingerprintResult } from '@creepjs/core';
import {
  formatBaselineInsight,
  getBaselineEstimate,
  type BaselineResponse,
} from '@/lib/uniqueness-baseline';
import {
  DataRow,
  FingerprintCollectorCard,
} from '@/components/FingerprintCollectorCard';

export function renderGraphicsCollectorCard(
  key: string,
  fingerprint: FingerprintResult,
  baseline?: BaselineResponse | null,
  t = en,
  format = 'en'
) {
  switch (key) {
    case 'canvas':
      if (!fingerprint.data.canvas) return null;
      return (
        <FingerprintCollectorCard
          key={key}
          techniqueKey={key}
          title={t.fields.canvas}
          hash={fingerprint.data.canvas.hash}
          timing={fingerprint.timings.canvas}
          insight={formatBaselineInsight(
            getBaselineEstimate(baseline, 'canvas'),
            baseline?.kAnonThreshold,
            baseline?.totalSamples,
            t.insight,
            format
          )}
        >
          {fingerprint.data.canvas.dataURL && (
            <div className="space-y-2">
              <div className="text-muted-foreground text-sm">
                {t.fields.rendering}:
              </div>
              <img
                src={fingerprint.data.canvas.dataURL}
                alt={t.fields.canvasImage}
                width={200}
                height={50}
                className="h-auto w-full rounded border"
              />
            </div>
          )}
        </FingerprintCollectorCard>
      );
    case 'webgl':
      if (!fingerprint.data.webgl) return null;
      return (
        <FingerprintCollectorCard
          key={key}
          techniqueKey={key}
          title={t.collectors.webgl}
          hash={fingerprint.data.webgl.version}
          timing={fingerprint.timings.webgl}
          insight={formatBaselineInsight(
            getBaselineEstimate(baseline, 'webgl'),
            baseline?.kAnonThreshold,
            baseline?.totalSamples,
            t.insight,
            format
          )}
        >
          <DataRow
            label={t.fields.vendor}
            value={fingerprint.data.webgl.vendor}
          />
          <DataRow
            label={t.fields.renderer}
            value={fingerprint.data.webgl.renderer}
          />
          {fingerprint.data.webgl.unmaskedVendor && (
            <DataRow
              label={t.fields.unmaskedVendor}
              value={fingerprint.data.webgl.unmaskedVendor}
            />
          )}
          {fingerprint.data.webgl.unmaskedRenderer && (
            <DataRow
              label="GPU"
              value={fingerprint.data.webgl.unmaskedRenderer}
            />
          )}
          <DataRow
            label={t.fields.version}
            value={fingerprint.data.webgl.version}
          />
          <DataRow
            label={t.fields.glslVersion}
            value={fingerprint.data.webgl.shadingLanguageVersion}
          />
        </FingerprintCollectorCard>
      );
    case 'svg':
      if (!fingerprint.data.svg) return null;
      return (
        <FingerprintCollectorCard
          key={key}
          techniqueKey={key}
          title={t.collectors.svg}
          hash={fingerprint.data.svg.hash}
          timing={fingerprint.timings.svg}
        >
          <DataRow
            label={t.fields.supported}
            value={fingerprint.data.svg.supported ? t.fields.yes : t.fields.no}
          />
          <div className="text-muted-foreground mt-2 text-sm">
            {t.fields.svgData}:
          </div>
          <code className="break-all text-xs">
            {fingerprint.data.svg.data.slice(0, 10).join(', ')}...
          </code>
        </FingerprintCollectorCard>
      );
    case 'css':
      if (!fingerprint.data.css) return null;
      return (
        <FingerprintCollectorCard
          key={key}
          techniqueKey={key}
          title={t.collectors.css}
          hash={fingerprint.data.css.hash}
          timing={fingerprint.timings.css}
          className="md:col-span-2"
        >
          <div className="text-muted-foreground mb-1 text-sm">
            {t.fields.computed}:
          </div>
          <div
            className="max-h-48 overflow-y-auto"
            tabIndex={0}
            role="group"
            aria-label={t.fields.computed}
          >
            <div className="grid gap-x-4 gap-y-1 text-xs sm:grid-cols-2">
              {Object.entries(fingerprint.data.css.styles)
                .slice(0, 20)
                .map(([key, value]) => (
                  <div key={key} className="flex justify-between gap-1">
                    <span className="text-muted-foreground truncate">
                      {key}:
                    </span>
                    <code className="truncate">{value}</code>
                  </div>
                ))}
            </div>
          </div>
        </FingerprintCollectorCard>
      );
    case 'textMetrics':
      if (!fingerprint.data.textMetrics) return null;
      return (
        <FingerprintCollectorCard
          key={key}
          techniqueKey={key}
          title={t.collectors.textMetrics}
          hash={fingerprint.data.textMetrics.hash}
          timing={fingerprint.timings.textMetrics}
        >
          <div className="text-muted-foreground mb-1 text-sm">
            {t.fields.measured}:
          </div>
          <code className="break-all text-xs">
            {fingerprint.data.textMetrics.data.slice(0, 8).join(', ')}
            ...
          </code>
        </FingerprintCollectorCard>
      );
    default:
      return null;
  }
}
