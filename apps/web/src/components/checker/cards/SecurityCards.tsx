import en from '@/messages/en/cards.json';
import { interpolate } from '@/lib/messages';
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

export function renderSecurityCollectorCard(
  key: string,
  fingerprint: FingerprintResult,
  baseline?: BaselineResponse | null,
  t = en,
  format = 'en'
) {
  switch (key) {
    case 'lies':
      if (!fingerprint.data.lies) return null;
      return (
        <FingerprintCollectorCard
          key={key}
          techniqueKey={key}
          title={t.collectors.lies}
          hash={fingerprint.data.lies.hash}
          timing={fingerprint.timings.lies}
          className="md:col-span-2"
        >
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-2">
              <DataRow
                label={t.fields.inconsistencyCount}
                value={fingerprint.data.lies.liesCount}
              />
              <DataRow
                label={t.fields.trustScore}
                value={`${fingerprint.data.lies.trustScore}/100`}
              />
              <div className="mt-2">
                <div className="text-muted-foreground mb-1 text-xs">
                  {t.fields.trustLevel}:
                </div>
                <div className="bg-muted h-2 w-full rounded-full">
                  <div
                    className={`h-2 rounded-full transition-all ${
                      fingerprint.data.lies.trustScore >= 80
                        ? 'bg-green-500'
                        : fingerprint.data.lies.trustScore >= 60
                          ? 'bg-yellow-500'
                          : 'bg-red-500'
                    }`}
                    style={{
                      width: `${fingerprint.data.lies.trustScore}%`,
                    }}
                  />
                </div>
              </div>
            </div>
            <div className="space-y-1">
              {fingerprint.data.lies.inconsistencies.length > 0 ? (
                <>
                  <div className="text-muted-foreground mb-1 text-xs">
                    {t.fields.inconsistencies}:
                  </div>
                  <div
                    className="max-h-32 space-y-1 overflow-y-auto"
                    tabIndex={0}
                    role="group"
                    aria-label={t.fields.warnings}
                  >
                    {fingerprint.data.lies.inconsistencies.map(
                      (inconsistency, i) => (
                        <div
                          key={i}
                          className="text-xs text-yellow-800 dark:text-yellow-400"
                        >
                          • {inconsistency}
                        </div>
                      )
                    )}
                  </div>
                </>
              ) : (
                <div className="text-xs text-green-800 dark:text-green-400">
                  ✓ {t.fields.noInconsistencies}
                </div>
              )}
            </div>
          </div>
        </FingerprintCollectorCard>
      );
    case 'resistance':
      if (!fingerprint.data.resistance) return null;
      return (
        <FingerprintCollectorCard
          key={key}
          techniqueKey={key}
          title={t.collectors.resistance}
          timing={fingerprint.timings.resistance}
          className="md:col-span-2"
        >
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-1">
              <DataRow
                label={t.fields.privacyTool}
                value={
                  fingerprint.data.resistance.privacyToolDetected ? (
                    <RiskBadge level="high" label={t.fields.detected} />
                  ) : (
                    <RiskBadge level="low" label={t.fields.notDetected} />
                  )
                }
              />
              <DataRow
                label={t.fields.totalDetections}
                value={fingerprint.data.resistance.totalDetections}
                riskLevel={
                  fingerprint.data.resistance.totalDetections > 5
                    ? 'high'
                    : fingerprint.data.resistance.totalDetections > 2
                      ? 'medium'
                      : 'low'
                }
              />
            </div>
            <div className="space-y-1">
              <div className="text-muted-foreground mb-1 text-xs">
                {t.fields.indicators}:
              </div>
              <div className="space-y-1">
                {fingerprint.data.resistance.detections.webdriver && (
                  <div className="flex items-center gap-2">
                    <RiskBadge level="high" label="Webdriver" />
                  </div>
                )}
                {fingerprint.data.resistance.detections.headless && (
                  <div className="flex items-center gap-2">
                    <RiskBadge level="high" label={t.fields.headless} />
                  </div>
                )}
                {fingerprint.data.resistance.detections.puppeteerDetected && (
                  <div className="flex items-center gap-2">
                    <RiskBadge level="high" label="Puppeteer" />
                  </div>
                )}
                {fingerprint.data.resistance.detections.seleniumDetected && (
                  <div className="flex items-center gap-2">
                    <RiskBadge level="high" label="Selenium" />
                  </div>
                )}
                {fingerprint.data.resistance.detections.phantomJSDetected && (
                  <div className="flex items-center gap-2">
                    <RiskBadge level="high" label="PhantomJS" />
                  </div>
                )}
                {fingerprint.data.resistance.totalDetections === 0 && (
                  <div className="flex items-center gap-2">
                    <RiskBadge level="low" label={t.fields.noAutomation} />
                  </div>
                )}
              </div>
            </div>
          </div>
          <div className="mt-2 border-t pt-2">
            <div className="text-muted-foreground mb-1 text-sm">
              {t.fields.allDetections}:
            </div>
            <div
              className="grid max-h-48 gap-1 overflow-y-auto text-xs sm:grid-cols-2"
              tabIndex={0}
              role="group"
              aria-label={t.fields.flags}
            >
              {Object.entries(fingerprint.data.resistance.detections).map(
                ([key, value]) => (
                  <div key={key} className="flex justify-between gap-1">
                    <span className="text-muted-foreground">{key}:</span>
                    <span
                      className={
                        value
                          ? 'text-yellow-800 dark:text-yellow-400'
                          : 'text-green-800 dark:text-green-400'
                      }
                    >
                      {value ? t.fields.detected : t.fields.notFlagged}
                    </span>
                  </div>
                )
              )}
            </div>
          </div>
        </FingerprintCollectorCard>
      );
    case 'timezone':
      if (!fingerprint.data.timezone) return null;
      return (
        <FingerprintCollectorCard
          key={key}
          techniqueKey={key}
          title={t.collectors.timezone}
          hash={fingerprint.data.timezone.timezone}
          timing={fingerprint.timings.timezone}
          insight={formatBaselineInsight(
            getBaselineEstimate(baseline, 'timezone'),
            baseline?.kAnonThreshold,
            baseline?.totalSamples,
            t.insight,
            format
          )}
        >
          <DataRow
            label={t.collectors.timezone}
            value={fingerprint.data.timezone.timezone}
          />
          <DataRow
            label={t.fields.offset}
            value={interpolate(t.fields.minutes, {
              value: fingerprint.data.timezone.timezoneOffset,
            })}
          />
          <DataRow
            label={t.fields.locale}
            value={fingerprint.data.timezone.locale}
          />
          {fingerprint.data.timezone.calendar && (
            <DataRow
              label={t.fields.calendar}
              value={fingerprint.data.timezone.calendar}
            />
          )}
          {fingerprint.data.timezone.numberingSystem && (
            <DataRow
              label={t.fields.numbering}
              value={fingerprint.data.timezone.numberingSystem}
            />
          )}
          {fingerprint.data.timezone.currency && (
            <DataRow
              label={t.fields.currency}
              value={fingerprint.data.timezone.currency}
            />
          )}
        </FingerprintCollectorCard>
      );
    case 'domBlockers':
      if (!fingerprint.data.domBlockers) return null;
      return (
        <FingerprintCollectorCard
          key={key}
          techniqueKey={key}
          title={t.collectors.domBlockers}
          timing={fingerprint.timings.domBlockers}
          className="md:col-span-2"
        >
          {fingerprint.data.domBlockers.detected.length === 0 ? (
            <div className="text-muted-foreground text-sm">
              {t.fields.noBlockers}
            </div>
          ) : (
            <div className="flex flex-wrap gap-2">
              {fingerprint.data.domBlockers.detected.map((blocker) => (
                <span
                  key={blocker}
                  className="bg-muted rounded-full px-3 py-1 text-xs font-medium"
                >
                  {blocker}
                </span>
              ))}
            </div>
          )}
        </FingerprintCollectorCard>
      );
    case 'consoleErrors':
      if (!fingerprint.data.consoleErrors) return null;
      return (
        <FingerprintCollectorCard
          key={key}
          techniqueKey={key}
          title={t.collectors.consoleErrors}
          hash={fingerprint.data.consoleErrors.hash}
          timing={fingerprint.timings.consoleErrors}
        >
          <DataRow
            label={t.fields.stackDepth}
            value={fingerprint.data.consoleErrors.stackDepth}
          />
          <DataRow
            label={t.fields.errorProps}
            value={fingerprint.data.consoleErrors.errorProtoProps}
          />
          <DataRow
            label={t.fields.methods}
            value={fingerprint.data.consoleErrors.consoleMethods.join(', ')}
          />
        </FingerprintCollectorCard>
      );
    default:
      return null;
  }
}
