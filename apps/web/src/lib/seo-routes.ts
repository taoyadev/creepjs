import { translatedRoutes, localePath } from './locales';
import signals from '@/messages/en/signals.json';
import { GUIDE_DATE } from './comparison-guide';
import { DIRECTORY_LISTED } from './proxy-providers';
import { SITE_CONFIG } from './metadata';

export type ChangeFrequency =
  | 'always'
  | 'hourly'
  | 'daily'
  | 'weekly'
  | 'monthly'
  | 'yearly'
  | 'never';

export interface SeoRoute {
  path: string;
  title: string;
  description: string;
  section: 'core' | 'docs' | 'guide' | 'fingerprint' | 'legal' | 'ip-lookup';
  changeFrequency: ChangeFrequency;
  priority: number;
  /**
   * Per-route content date for the sitemap. Only set when the route's visible
   * content actually changes; unset routes fall back to LAST_SEO_UPDATE.
   */
  lastModified?: Date;
}

export interface FingerprintTechnique {
  slug: string;
  name: string;
  description: string;
  category: string;
}

export const LAST_SEO_UPDATE = new Date('2026-10-29');

export const IP_PROXY_PILOT_PATH = '/ip-lookup/how-to-tell-if-an-ip-is-a-proxy';

export const IP_PROXY_PILOT_ROUTE = {
  path: IP_PROXY_PILOT_PATH,
  title: 'How to Tell If an IP Is a Proxy',
  description:
    'Check an IPv4 or IPv6 address for proxy, VPN, Tor, datacenter, network, risk, and evidence signals, then learn how to interpret the result.',
  section: 'ip-lookup',
  changeFrequency: 'monthly',
  priority: 0.78,
  lastModified: new Date('2026-10-29'),
} as const satisfies SeoRoute;

export const STATIC_SEO_ROUTES = [
  {
    path: '/',
    title: SITE_CONFIG.title,
    description:
      'Run a privacy-first browser fingerprint check, inspect IP risk context, and learn what websites can infer about your device and network.',
    section: 'core',
    changeFrequency: 'weekly',
    priority: 1,
    lastModified: new Date(GUIDE_DATE),
  },
  {
    path: '/checker',
    lastModified: new Date(GUIDE_DATE),
    title: 'Fingerprint Checker',
    description:
      'Inspect local scans or interpret the optional comparison against recorded API submissions.',
    section: 'core',
    changeFrequency: 'weekly',
    priority: 0.95,
  },
  {
    path: '/ip',
    title: 'IP Risk Checker',
    description:
      'Check IP risk, ASN, geolocation, proxy, VPN, Tor, datacenter, and routing signals through the CreepJS API.',
    section: 'core',
    changeFrequency: 'weekly',
    priority: 0.9,
  },
  {
    path: '/fingerprint',
    title: 'Browser Fingerprint Signals',
    description:
      'Browse the full CreepJS library of browser fingerprinting signals, including canvas, WebGL, WebRTC, fonts, storage, and privacy checks.',
    section: 'fingerprint',
    changeFrequency: 'weekly',
    priority: 0.9,
  },
  IP_PROXY_PILOT_ROUTE,
  {
    path: '/guide/static-vs-rotating-proxies',
    title: 'Static vs rotating proxies',
    description:
      'Compare proxy session behavior, network categories, billing units, and evaluation methods.',
    section: 'guide',
    changeFrequency: 'monthly',
    priority: 0.75,
    lastModified: new Date('2026-10-29'),
  },
  ...(DIRECTORY_LISTED
    ? [
        {
          path: '/proxy-providers',
          title: 'Proxy providers',
          description:
            'Reviewed partner proxy information, limitations, and sources.',
          section: 'guide',
          changeFrequency: 'monthly',
          priority: 0.7,
          lastModified: new Date('2026-10-29'),
        } as const,
      ]
    : []),
  {
    path: '/docs',
    lastModified: new Date(GUIDE_DATE),
    title: 'Documentation',
    description:
      'Read the CreepJS API, SDK, collector, and integration documentation for privacy-first browser fingerprinting.',
    section: 'docs',
    changeFrequency: 'weekly',
    priority: 0.85,
  },
  {
    path: '/playground',
    title: 'API Playground',
    description:
      'Generate a token, inspect sample payloads, and test CreepJS browser fingerprinting API calls.',
    section: 'core',
    changeFrequency: 'monthly',
    priority: 0.8,
  },
  {
    path: '/guide/what-is-browser-fingerprinting',
    title: 'What Is Browser Fingerprinting?',
    description:
      'Learn how browser fingerprinting works, which signals are collected, and how privacy tools reduce tracking.',
    section: 'guide',
    changeFrequency: 'monthly',
    priority: 0.8,
  },
  {
    path: '/privacy',
    title: 'Privacy Policy',
    description:
      'Review how CreepJS handles privacy, client-side fingerprinting, API tokens, and data minimization.',
    section: 'legal',
    changeFrequency: 'yearly',
    priority: 0.55,
    lastModified: new Date('2026-10-30'),
  },
  {
    path: '/terms',
    title: 'Terms of Service',
    description:
      'Review the CreepJS terms of service covering acceptable use, API tokens, and service limits.',
    section: 'legal',
    changeFrequency: 'yearly',
    priority: 0.5,
    lastModified: new Date('2026-10-29'),
  },
] as const satisfies readonly SeoRoute[];

export const FINGERPRINT_TECHNIQUES = [
  {
    slug: 'canvas',
    ...signals.items.canvas,
    category: 'Graphics',
  },
  {
    slug: 'webgl',
    ...signals.items.webgl,
    category: 'Graphics',
  },
  {
    slug: 'navigator',
    ...signals.items.navigator,
    category: 'Browser',
  },
  {
    slug: 'screen',
    ...signals.items.screen,
    category: 'Hardware',
  },
  {
    slug: 'fonts',
    ...signals.items.fonts,
    category: 'System',
  },
  {
    slug: 'timezone',
    ...signals.items.timezone,
    category: 'System',
  },
  {
    slug: 'audio',
    ...signals.items.audio,
    category: 'Audio',
  },
  {
    slug: 'media-devices',
    ...signals.items['media-devices'],
    category: 'Hardware',
  },
  {
    slug: 'emoji-rendering',
    ...signals.items['emoji-rendering'],
    category: 'Graphics',
  },
  {
    slug: 'speech-voices',
    ...signals.items['speech-voices'],
    category: 'Audio',
  },
  {
    slug: 'svg-rendering',
    ...signals.items['svg-rendering'],
    category: 'Graphics',
  },
  {
    slug: 'math-precision',
    ...signals.items['math-precision'],
    category: 'System',
  },
  {
    slug: 'css-styles',
    ...signals.items['css-styles'],
    category: 'Browser',
  },
  {
    slug: 'text-metrics',
    ...signals.items['text-metrics'],
    category: 'Graphics',
  },
  {
    slug: 'html-element',
    ...signals.items['html-element'],
    category: 'Browser',
  },
  {
    slug: 'console-errors',
    ...signals.items['console-errors'],
    category: 'System',
  },
  {
    slug: 'dom-rect',
    ...signals.items['dom-rect'],
    category: 'Browser',
  },
  {
    slug: 'mime-types',
    ...signals.items['mime-types'],
    category: 'Browser',
  },
  {
    slug: 'anti-fingerprint',
    ...signals.items['anti-fingerprint'],
    category: 'Privacy',
  },
  {
    slug: 'content-window',
    ...signals.items['content-window'],
    category: 'Browser',
  },
  {
    slug: 'css-media',
    ...signals.items['css-media'],
    category: 'Browser',
  },
  {
    slug: 'screen-frame',
    ...signals.items['screen-frame'],
    category: 'Hardware',
  },
  {
    slug: 'screen-resolution',
    ...signals.items['screen-resolution'],
    category: 'Hardware',
  },
  {
    slug: 'color-depth',
    ...signals.items['color-depth'],
    category: 'Hardware',
  },
  {
    slug: 'color-gamut',
    ...signals.items['color-gamut'],
    category: 'Hardware',
  },
  {
    slug: 'hardware-concurrency',
    ...signals.items['hardware-concurrency'],
    category: 'Hardware',
  },
  {
    slug: 'device-memory',
    ...signals.items['device-memory'],
    category: 'Hardware',
  },
  {
    slug: 'touch-support',
    ...signals.items['touch-support'],
    category: 'Hardware',
  },
  {
    slug: 'monochrome',
    ...signals.items.monochrome,
    category: 'Hardware',
  },
  {
    slug: 'hdr',
    ...signals.items.hdr,
    category: 'Hardware',
  },
  {
    slug: 'vendor',
    ...signals.items.vendor,
    category: 'Browser',
  },
  {
    slug: 'vendor-flavors',
    ...signals.items['vendor-flavors'],
    category: 'Browser',
  },
  {
    slug: 'plugins',
    ...signals.items.plugins,
    category: 'Browser',
  },
  {
    slug: 'pdf-viewer',
    ...signals.items['pdf-viewer'],
    category: 'Browser',
  },
  {
    slug: 'cookies-enabled',
    ...signals.items['cookies-enabled'],
    category: 'Browser',
  },
  {
    slug: 'indexed-db',
    ...signals.items['indexed-db'],
    category: 'Browser',
  },
  {
    slug: 'local-storage',
    ...signals.items['local-storage'],
    category: 'Browser',
  },
  {
    slug: 'session-storage',
    ...signals.items['session-storage'],
    category: 'Browser',
  },
  {
    slug: 'open-database',
    ...signals.items['open-database'],
    category: 'Browser',
  },
  {
    slug: 'languages',
    ...signals.items.languages,
    category: 'System',
  },
  {
    slug: 'platform',
    ...signals.items.platform,
    category: 'System',
  },
  {
    slug: 'date-time-locale',
    ...signals.items['date-time-locale'],
    category: 'System',
  },
  {
    slug: 'architecture',
    ...signals.items.architecture,
    category: 'System',
  },
  {
    slug: 'cpu-class',
    ...signals.items['cpu-class'],
    category: 'System',
  },
  {
    slug: 'os-cpu',
    ...signals.items['os-cpu'],
    category: 'System',
  },
  {
    slug: 'reduced-motion',
    ...signals.items['reduced-motion'],
    category: 'Accessibility',
  },
  {
    slug: 'reduced-transparency',
    ...signals.items['reduced-transparency'],
    category: 'Accessibility',
  },
  {
    slug: 'inverted-colors',
    ...signals.items['inverted-colors'],
    category: 'Accessibility',
  },
  {
    slug: 'forced-colors',
    ...signals.items['forced-colors'],
    category: 'Accessibility',
  },
  {
    slug: 'contrast',
    ...signals.items.contrast,
    category: 'Accessibility',
  },
  {
    slug: 'font-preferences',
    ...signals.items['font-preferences'],
    category: 'System',
  },
  {
    slug: 'private-click-measurement',
    ...signals.items['private-click-measurement'],
    category: 'Privacy',
  },
  {
    slug: 'webrtc',
    ...signals.items.webrtc,
    category: 'Network',
  },
  {
    slug: 'service-worker',
    ...signals.items['service-worker'],
    category: 'Network',
  },
  {
    slug: 'lies',
    ...signals.items.lies,
    category: 'Privacy',
  },
] as const satisfies readonly FingerprintTechnique[];

export const FINGERPRINT_SEO_BY_SLUG = Object.fromEntries(
  FINGERPRINT_TECHNIQUES.map((technique) => [technique.slug, technique])
) as Record<string, FingerprintTechnique>;

export const FINGERPRINT_SEO_ROUTES = FINGERPRINT_TECHNIQUES.map(
  (technique) =>
    ({
      path: `/fingerprint/${technique.slug}`,
      title: technique.name,
      description: technique.description,
      section: 'fingerprint',
      changeFrequency: 'monthly',
      priority: 0.62,
    }) satisfies SeoRoute
);

export const INDEXABLE_ROUTES = [
  ...STATIC_SEO_ROUTES,
  ...FINGERPRINT_SEO_ROUTES,
  ...translatedRoutes.map(({ locale, section }) => ({
    ...STATIC_SEO_ROUTES.find(
      (route) => route.path === localePath('en', section)
    )!,
    path: localePath(locale, section),
    lastModified: new Date('2026-12-28'),
  })),
] as const satisfies readonly SeoRoute[];

export const FEATURED_FINGERPRINT_SLUGS = [
  'canvas',
  'webgl',
  'webrtc',
  'anti-fingerprint',
  'navigator',
  'fonts',
] as const;

export const FEATURED_FINGERPRINT_ROUTES = FEATURED_FINGERPRINT_SLUGS.map(
  (slug) => FINGERPRINT_SEO_BY_SLUG[slug]
);

export function absoluteUrl(path: string) {
  if (path === '/') return SITE_CONFIG.url;
  return `${SITE_CONFIG.url}${path}`;
}
