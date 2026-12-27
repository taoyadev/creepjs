// Keep the static guide, the comparison controls and the text copies in sync.
export const GUIDE_DATE = '2026-12-27';

export const comparisonGuide = {
  local:
    'The checker scans the browser that opens it. To compare settings, change one setting, choose Refresh Fingerprint, then select two saved scans and choose Compare Selected. This uses local history and sends no population query.',
  request:
    'Choosing “Compare with population” sends the available Canvas hash, WebGL renderer, timezone, font count and screen dimensions with pixel ratio to the CreepJS API. These values travel in the request URL. You can skip this step and still use the local report.',
  sample:
    'The sample counts all recorded fingerprint API submissions over time. It includes repeat submissions and those missing a trait. Looking up a comparison does not add a sample.',
  example:
    'For example, 20 matches in 200 submissions give a 10% match share and 90% rarity. This describes one group in the sample. It cannot tell you how many people share your browser or whether you are unique.',
  limits:
    'The current threshold is 20. Below 20 total submissions the sample is warming up. Below 20 matches for a trait, its count and share are withheld. A missing or withheld estimate is unknown, never zero.',
  recovery:
    'If the comparison times out or returns no usable traits, the local report stays available. Inspect missing signals before retrying. For a 429 response, wait the number of seconds in the Retry-After header.',
  sdk: 'The SDK and playground can send a full snapshot with a token. An SDK cache hit skips that submission. The checker’s optional lookup is separate from a full submission.',
  permission:
    'An assistant reading this guide cannot measure your browser or IP, run a scan on your device, or retrieve a private report from an ID. To interpret a result, use only the trait name, counts or status you choose to share.',
} as const;
