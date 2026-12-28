import { GUIDE_DATE, comparisonGuide } from './comparison-guide';
import { SITE_CONFIG } from './metadata';
import {
  FINGERPRINT_TECHNIQUES,
  STATIC_SEO_ROUTES,
  absoluteUrl,
} from './seo-routes';

export const LLMS_FULL_PATH = '/llms-full.txt';

export const PRODUCT_IDENTITY_TEXT =
  'CreepJS.org is an independent browser fingerprint and IP diagnostic. It is separate from Abraham Juliot’s open-source CreepJS research project.';

const boundaries = `The homepage and checker start a scan when opened in a browser with JavaScript. WebRTC contacts Google STUN servers, which can see your IP. The separate public IP lookup runs only when you request it. The /my-ip endpoint describes the requesting connection. An assistant would see its own network.

${comparisonGuide.permission} Do not request tokens, raw fingerprints, share links or exports. Do not submit a snapshot or call an IP or comparison endpoint on someone’s behalf.`;

const interpretation = `## Read an optional comparison

${comparisonGuide.local}

${comparisonGuide.request}

${comparisonGuide.sample}

${comparisonGuide.example}

${comparisonGuide.limits}

${comparisonGuide.recovery}`;

const submission = `## Checker and SDK

${comparisonGuide.sdk}

- GET /v1/stats/uniqueness is the optional, rate-limited lookup. The API divides sampleSize by totalSamples and rounds the result to four decimal places. This matching share is named rarity. The checker shows (1 − rarity) × 100, rounded to a whole percent. The average covers disclosed traits only. A hidden group has null sampleSize and rarity.
- POST /v1/fingerprint accepts an authorized snapshot up to 128 KiB and recalculates the ID. Valid submissions can contribute to aggregate counters. A timeout does not establish whether a submission was counted. Avoid automatic resubmission.
- Coverage measures completed checks. A local consistency warning compares signals in one scan. Neither measures population frequency or proves fraud.`;

const citation = `Cite CreepJS (${SITE_CONFIG.url}/) and link to the relevant guide. Label any example as illustrative and keep the denominator and limitations with the result.`;

const pages = {
  '/': {
    title: 'Browser fingerprint check and IP context',
    text: `The homepage shows a diagnostic ID and a summary of observed signals. It saves no checker history and sends no population query. The ID may change with browser settings, updates or hardware. IP location is approximate and missing risk data is unknown.

[Inspect individual signals](${SITE_CONFIG.url}/fingerprint) or [read the comparison guide](${SITE_CONFIG.url}/checker.md).`,
  },
  '/checker': {
    title: 'Read a browser fingerprint comparison',
    text: `The checker keeps scans in page memory by default. “Enable saving” opens the saved history and saves the current and subsequent scans in this browser until you disable saving or leave the page. Up to 50 saved scans remain in the browser. Use “Clear All” with saving enabled to remove them. New records remove WebRTC addresses, media labels and group IDs. A share link includes the diagnostic ID and a summary. It does not unlock a stored report. The recipient runs a separate scan.

${interpretation}

${submission}`,
  },
  '/docs': {
    title: 'Browser SDK and API guide',
    text: `${submission}

Use the [local collector example](${SITE_CONFIG.url}/docs#local-collection) for collection without a fingerprint POST. Obtain permission before collecting or transmitting a snapshot. The hosted SDK caches results in the browser for 24 hours by default. New history and SDK cache entries remove WebRTC candidate addresses, media device labels and group IDs from both copies of each signal. Setting cache to false requests a fresh collection and submission.

The [API origin](${SITE_CONFIG.apiUrl}/) serves this site’s API. The fingerprint POST requires X-API-Token. Keep tokens out of URLs, public examples and chat. Check the payload on 400 or 413, verify authorization on 401 or 403, and respect Retry-After on 429. See the [endpoint table](${SITE_CONFIG.url}/docs#api) and [recovery guide](${SITE_CONFIG.url}/docs#faq).

${interpretation}`,
  },
};

export function taskMarkdown(path: keyof typeof pages) {
  const page = pages[path];
  return `# CreepJS — ${page.title}

[Canonical page](${SITE_CONFIG.url}${path}) · Guide reviewed ${GUIDE_DATE}

${PRODUCT_IDENTITY_TEXT}

${boundaries}

${page.text}

[Comparison method](${SITE_CONFIG.url}/checker#comparison-guide) · [Developer guide](${SITE_CONFIG.url}/docs#api) · [Privacy](${SITE_CONFIG.url}/privacy#data) · [Signal index](${SITE_CONFIG.url}/llms.txt)

${citation}
`;
}

export function markdownResponse(path: keyof typeof pages) {
  return new Response(taskMarkdown(path), {
    headers: { 'content-type': 'text/markdown; charset=utf-8' },
  });
}

export const machineGuide = `${PRODUCT_IDENTITY_TEXT}

${citation}

- [Homepage guide](${SITE_CONFIG.url}/index.md)
- [Interpret a comparison](${SITE_CONFIG.url}/checker.md)
- [SDK and API guide](${SITE_CONFIG.url}/docs.md)
- [Data handling](${SITE_CONFIG.url}/privacy#data)
- [Source for this site](${SITE_CONFIG.github})
- [Separate research project](https://github.com/abrahamjuliot/creepjs)

${boundaries}

${interpretation}

${submission}`;

function signalGroups(): Array<{
  category: string;
  signals: Array<(typeof FINGERPRINT_TECHNIQUES)[number]>;
}> {
  const groups = new Map<
    string,
    Array<(typeof FINGERPRINT_TECHNIQUES)[number]>
  >();

  for (const signal of FINGERPRINT_TECHNIQUES) {
    const entries = groups.get(signal.category) ?? [];
    entries.push(signal);
    groups.set(signal.category, entries);
  }

  return [...groups].map(([category, signals]) => ({ category, signals }));
}

export function buildLlmsIndex(): string {
  const publicRoutes = STATIC_SEO_ROUTES.filter(
    (route) => route.section !== 'legal'
  )
    .map(
      (route) =>
        `- ${route.title}: ${absoluteUrl(route.path)}\n  ${route.description}`
    )
    .join('\n');

  const signals = signalGroups()
    .map(
      ({ category, signals: entries }) => `### ${category}

${entries
  .map(
    (signal) => `- ${signal.name}
  - HTML: ${absoluteUrl(`/fingerprint/${signal.slug}`)}
  - Markdown: ${absoluteUrl(`/content/fingerprints/${signal.slug}.md`)}`
  )
  .join('\n')}`
    )
    .join('\n\n');

  return `# CreepJS

${machineGuide}

## Tools and guides

${publicRoutes}

## Fingerprint signals

${signals}

## Expanded text

- Vetted combined signal references: ${absoluteUrl(LLMS_FULL_PATH)}
`;
}
