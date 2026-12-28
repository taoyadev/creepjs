import en from '@/messages/en/ip.json';
import type { PublicIpLookupResult } from './public-ip-lookup';

export function assessIpResult(result: PublicIpLookupResult, messages = en) {
  const t = messages.assessment;
  const { data } = result;
  const hasRisk =
    typeof data.score?.risk_score === 'number' &&
    Number.isFinite(data.score.risk_score);
  const proxy = [
    data.classification?.is_proxy,
    data.classification?.is_vpn,
    data.classification?.is_tor,
  ];
  const proxyFound = proxy.some((flag) => flag === true);
  const missing = [
    !hasRisk && messages.risk,
    !proxy.every((flag) => typeof flag === 'boolean') && t.classification,
    !data.network?.asn &&
      !data.network?.org &&
      !data.network?.owner &&
      t.ownership,
    !data.location?.country && !data.location?.country_code && t.geo,
  ].filter((item): item is string => Boolean(item));
  const empty =
    !hasRisk &&
    !data.classification &&
    !data.location &&
    !data.network &&
    !data.routing;
  const elevated = result.highRisk === true || proxyFound;
  return {
    state: empty ? 'no-result' : missing.length ? 'partial' : 'success',
    elevated,
    missing,
    title: empty
      ? t.noData
      : proxyFound
        ? t.proxy
        : elevated
          ? t.high
          : hasRisk
            ? t.low
            : t.missing,
    badge: empty
      ? t.noResult
      : !hasRisk
        ? t.partial
        : elevated
          ? t.review
          : t.scored,
    explanation: empty
      ? t.emptyInfo
      : elevated
        ? t.reviewInfo
        : hasRisk
          ? t.lowInfo
          : t.unknownInfo,
  };
}
