import type { FingerprintResult } from '@creepjs/core';
import type { OwnIpSummary } from '@/lib/own-ip';
import type { OwnIpState } from '@/components/checker/hooks/useOwnIp';
import { interpolate, plural } from '@/lib/messages';
import en from '@/messages/en/network.json';

export type TrustTone = 'clear' | 'neutral' | 'review';

export interface TrustDimension {
  label: string;
  value: string;
  detail: string;
  tone: TrustTone;
}

export interface NetworkTrustModel {
  headline: string;
  summary: string;
  tone: TrustTone;
  dimensions: TrustDimension[];
  guidance: string[];
  ip: OwnIpSummary | null;
}

function automationSignals(result: FingerprintResult, t: typeof en) {
  const detections = result.data.resistance?.detections ?? {};
  return [
    result.data.navigator?.webdriver === true ? 'webdriver' : null,
    detections.webdriver ? t.webdriver : null,
    detections.headless ? t.headless : null,
    detections.puppeteerDetected ? t.puppeteer : null,
    detections.seleniumDetected ? t.selenium : null,
  ].filter((signal): signal is string => signal !== null);
}

function riskTone(ip: OwnIpSummary): TrustTone {
  if (ip.risk?.highRisk || (ip.risk?.score ?? 0) >= 50) return 'review';
  return ip.risk ? 'clear' : 'neutral';
}

export function buildNetworkTrustModel(
  result: FingerprintResult,
  ownIp: OwnIpState,
  t = en,
  format = 'en-US'
): NetworkTrustModel {
  const liesCount = result.data.lies?.liesCount;
  const automation = automationSignals(result, t);
  const coverage = Math.round(
    (result.coverage?.ratio ?? result.confidence) * 100
  );
  const ip = ownIp.status === 'ready' ? ownIp.data : null;
  const missing = (label: string): TrustDimension => ({
    label,
    value: t.unavailable,
    detail: t.missingDetail,
    tone: 'neutral',
  });
  const dimensions: TrustDimension[] = [
    typeof liesCount !== 'number'
      ? missing(t.consistency)
      : {
          label: t.consistency,
          value:
            liesCount === 0
              ? t.consistent
              : plural(t.inconsistencies, liesCount, format),
          detail: liesCount === 0 ? t.consistentDetail : t.inconsistentDetail,
          tone: liesCount === 0 ? 'clear' : 'review',
        },
    !result.data.resistance?.detections &&
    typeof result.data.navigator?.webdriver !== 'boolean'
      ? missing(t.automation)
      : {
          label: t.automation,
          value: automation.length
            ? new Intl.ListFormat(format).format(automation)
            : t.noAutomation,
          detail: automation.length ? t.automationDetail : t.noAutomationDetail,
          tone: automation.length ? 'review' : 'clear',
        },
    {
      label: t.coverage,
      value: interpolate(t.complete, {
        percent: (coverage / 100).toLocaleString(format, { style: 'percent' }),
      }),
      detail: interpolate(t.coverageDetail, {
        successful: result.coverage.successful.toLocaleString(format),
        failed: result.coverage.failed.toLocaleString(format),
        skipped: result.coverage.skipped.toLocaleString(format),
      }),
      tone: coverage >= 80 ? 'clear' : 'neutral',
    },
    typeof result.data.resistance?.privacyToolDetected !== 'boolean'
      ? missing(t.resistance)
      : {
          label: t.resistance,
          value: result.data.resistance.privacyToolDetected
            ? t.resistanceDetected
            : t.noResistance,
          detail: result.data.resistance.privacyToolDetected
            ? t.resistanceDetail
            : t.noResistanceDetail,
          tone: 'neutral',
        },
  ];

  if (ownIp.status !== 'ready') {
    const detail = {
      idle: t.idleDetail,
      loading: t.loadingDetail,
      error: t.errorDetail,
    };
    dimensions.push({
      label: t.context,
      value: ownIp.status === 'error' ? t.unavailable : t[ownIp.status],
      detail: detail[ownIp.status],
      tone: 'neutral',
    });
  } else {
    const { ip: address, location, asn, risk } = ownIp.data;
    const area = [location?.city, location?.region, location?.country_code]
      .filter(Boolean)
      .join(', ');
    const owner = [
      asn?.organization,
      asn?.number == null ? null : `AS${asn.number}`,
    ]
      .filter(Boolean)
      .join(' · ');
    dimensions.push({
      label: t.risk,
      value: risk ? (risk.band ?? risk.verdict ?? t.noBand) : t.geoOnly,
      detail:
        risk?.score != null
          ? interpolate(t.score, { score: risk.score, ip: address })
          : interpolate(risk ? t.noScore : t.noRisk, { ip: address }),
      tone: riskTone(ownIp.data),
    });
    dimensions.push({
      label: t.owner,
      value: owner || t.unavailable,
      detail: area || t.noLocation,
      tone: 'neutral',
    });
  }

  const review = dimensions.filter((dimension) => dimension.tone === 'review');
  return {
    headline: review.length > 0 ? t.review : t.clear,
    summary:
      review.length > 0
        ? plural(t.reviewSummary, review.length, format)
        : t.clearSummary,
    tone: review.length > 0 ? 'review' : 'clear',
    dimensions,
    guidance:
      review.length > 0
        ? [t.reviewBrowser, t.reviewNetwork]
        : [t.clearBrowser, t.clearNetwork],
    ip,
  };
}
