/**
 * Shared metadata configuration for CreepJS
 *
 * This file provides consistent metadata across all pages using Next.js
 * Metadata API. It includes SEO, Open Graph, Twitter Cards, and more.
 *
 * It centralizes canonical URLs, social metadata, and supported JSON-LD
 * entities without treating fixed character counts as a ranking rule.
 */

import type { Metadata } from 'next';
import { languagesFor, localeRoute, registry } from './locales';
import { GUIDE_DATE } from './comparison-guide';

// Base URL from environment variable with fallback
const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL || 'https://creepjs.org'
).replace(/\/$/, '');
const API_URL = (
  process.env.NEXT_PUBLIC_API_URL || 'https://api.creepjs.org'
).replace(/\/$/, '');

/**
 * Site-wide constants
 */
export const SITE_CONFIG = {
  name: 'CreepJS',
  title: 'CreepJS – Browser Fingerprint Checker and IP Risk',
  description:
    'Inspect the signals your browser exposes, compare local scans and understand public IP risk with this independent diagnostic.',
  url: SITE_URL,
  apiUrl: API_URL,
  ogImage: `${SITE_URL}/og-image.png`,
  keywords: [
    'browser fingerprinting',
    'privacy',
    'security',
    'web development',
    'fingerprint detection',
    'canvas fingerprinting',
    'webgl fingerprinting',
    'browser privacy',
    'anti-tracking',
    'device identification',
    'fingerprint testing',
    'online privacy',
    'privacy tools',
  ],
  author: {
    name: 'CreepJS',
    url: SITE_URL,
    email: 'hello@creepjs.org',
  },
  github: 'https://github.com/taoyadev/creepjs',
  sameAs: ['https://github.com/taoyadev/creepjs'],
  license: 'MIT',
} as const;

/**
 * Search-engine verification tags. Primary verification is DNS TXT
 * (docs/SEO_OPERATIONS.md); these env-driven meta tags are the fallback so
 * enabling them is a Pages env-var change, not a code change.
 */
const GOOGLE_SITE_VERIFICATION =
  process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION;
const BING_SITE_VERIFICATION = process.env.NEXT_PUBLIC_BING_SITE_VERIFICATION;

const siteVerification: Metadata['verification'] =
  GOOGLE_SITE_VERIFICATION || BING_SITE_VERIFICATION
    ? {
        ...(GOOGLE_SITE_VERIFICATION
          ? { google: GOOGLE_SITE_VERIFICATION }
          : {}),
        ...(BING_SITE_VERIFICATION
          ? { other: { 'msvalidate.01': BING_SITE_VERIFICATION } }
          : {}),
      }
    : undefined;

/**
 * Generate default metadata for a page
 *
 * @param title - Topic-first title for the current page
 * @param description - Page description for meta tags
 * @param path - Relative path from site root (e.g., '/checker')
 * @param ogImage - Custom Open Graph image URL (optional)
 * @param noIndex - Set to true to prevent search engine indexing
 * @returns Metadata object for Next.js
 */
export function generateMetadata({
  title,
  description,
  path = '',
  ogImage,
  noIndex = false,
}: {
  title?: string;
  description?: string;
  path?: string;
  ogImage?: string;
  noIndex?: boolean;
}): Metadata {
  const pageTitle =
    path === '/' ? SITE_CONFIG.title : title || SITE_CONFIG.title;
  const socialTitle =
    path === '/docs' && title ? `${title} | ${SITE_CONFIG.name}` : pageTitle;
  const markdown =
    path === '/'
      ? '/index.md'
      : path === '/checker' || path === '/docs'
        ? `${path}.md`
        : path.startsWith('/fingerprint/')
          ? `/content/fingerprints/${path.slice('/fingerprint/'.length)}.md`
          : null;
  const pageDescription = description || SITE_CONFIG.description;
  const canonicalUrl = `${SITE_CONFIG.url}${path}`;
  const imageUrl = ogImage || SITE_CONFIG.ogImage;

  return {
    // Basic metadata
    title: path === '/' ? { absolute: pageTitle } : pageTitle,
    description: pageDescription,
    keywords: [...SITE_CONFIG.keywords],
    authors: [{ name: SITE_CONFIG.author.name, url: SITE_CONFIG.author.url }],
    creator: SITE_CONFIG.author.name,
    publisher: SITE_CONFIG.author.name,

    // Canonical URL
    alternates: {
      canonical: canonicalUrl,
      languages: languagesFor(path, SITE_CONFIG.url),
      ...(markdown && {
        types: { 'text/markdown': SITE_CONFIG.url + markdown },
      }),
    },

    // Robots directives
    robots: noIndex
      ? {
          index: false,
          follow: false,
          nocache: true,
        }
      : {
          index: true,
          follow: true,
          nocache: false,
          googleBot: {
            index: true,
            follow: true,
            'max-video-preview': -1,
            'max-image-preview': 'large',
            'max-snippet': -1,
          },
        },

    // Open Graph
    openGraph: {
      type: 'website',
      locale: registry[localeRoute(path)?.locale ?? 'en'].format.replaceAll(
        '-',
        '_'
      ),
      url: canonicalUrl,
      title: socialTitle,
      description: pageDescription,
      siteName: SITE_CONFIG.name,
      images: [
        {
          url: imageUrl,
          width: 1200,
          height: 630,
          alt: socialTitle,
          type: 'image/png',
        },
      ],
    },

    // Twitter Card
    twitter: {
      card: 'summary_large_image',
      title: socialTitle,
      description: pageDescription,
      images: [imageUrl],
    },

    // Icons
    icons: {
      icon: [
        { url: '/favicon.ico', sizes: 'any' },
        { url: '/icon.svg', type: 'image/svg+xml' },
        { url: '/icon-192.png', sizes: '192x192', type: 'image/png' },
        { url: '/icon-512.png', sizes: '512x512', type: 'image/png' },
      ],
      apple: [{ url: '/apple-touch-icon.png', sizes: '180x180' }],
    },

    // Manifest
    manifest: '/site.webmanifest',

    // Verification tags (env-driven; see siteVerification above)
    verification: siteVerification,

    // Category
    category: 'technology',
  };
}

/**
 * Default metadata for the root layout
 * This serves as the base for all pages
 */
export const defaultMetadata: Metadata = {
  metadataBase: new URL(SITE_CONFIG.url),

  // Basic metadata
  title: SITE_CONFIG.title,
  description: SITE_CONFIG.description,
  keywords: [...SITE_CONFIG.keywords],
  authors: [{ name: SITE_CONFIG.author.name, url: SITE_CONFIG.author.url }],
  creator: SITE_CONFIG.author.name,
  publisher: SITE_CONFIG.author.name,

  // Robots
  robots: {
    index: true,
    follow: true,
    nocache: false,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },

  // Open Graph
  openGraph: {
    type: 'website',
    locale: 'en_US',
    url: SITE_CONFIG.url,
    title: SITE_CONFIG.title,
    description: SITE_CONFIG.description,
    siteName: SITE_CONFIG.name,
    images: [
      {
        url: SITE_CONFIG.ogImage,
        width: 1200,
        height: 630,
        alt: SITE_CONFIG.title,
        type: 'image/png',
      },
    ],
  },

  // Twitter Card
  twitter: {
    card: 'summary_large_image',
    title: SITE_CONFIG.title,
    description: SITE_CONFIG.description,
    images: [SITE_CONFIG.ogImage],
  },

  // Icons and manifest
  icons: {
    icon: [
      { url: '/favicon.ico', sizes: 'any' },
      { url: '/icon.svg', type: 'image/svg+xml' },
      { url: '/icon-192.png', sizes: '192x192', type: 'image/png' },
      { url: '/icon-512.png', sizes: '512x512', type: 'image/png' },
    ],
    apple: [{ url: '/apple-touch-icon.png', sizes: '180x180' }],
  },

  manifest: '/site.webmanifest',

  // Verification tags (env-driven; see siteVerification above)
  verification: siteVerification,

  // Category
  category: 'technology',

  // Alternate URLs (for internationalization if needed)
  // alternates: {
  //   canonical: SITE_CONFIG.url,
  //   languages: {
  //     'en-US': SITE_CONFIG.url,
  //   },
  // },

  // Other metadata
  other: {
    'application-name': SITE_CONFIG.name,
    'msapplication-TileColor': '#000000',
  },
};

/**
 * JSON-LD Schema.org structured data generators
 */
export const structuredData = {
  /**
   * Generate Organization schema
   */
  organization: () => ({
    '@context': 'https://schema.org',
    '@type': 'Organization',
    '@id': `${SITE_CONFIG.url}/#organization`,
    name: SITE_CONFIG.name,
    url: SITE_CONFIG.url,
    logo: `${SITE_CONFIG.url}/icon-512.png`,
    description: SITE_CONFIG.description,
    sameAs: SITE_CONFIG.sameAs,
  }),

  /**
   * Generate WebSite schema
   */
  website: () => ({
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    '@id': `${SITE_CONFIG.url}/#website`,
    publisher: { '@id': `${SITE_CONFIG.url}/#organization` },
    name: SITE_CONFIG.name,
    url: SITE_CONFIG.url,
    description: SITE_CONFIG.description,
  }),

  /**
   * Generate WebApplication schema
   */
  webApplication: ({
    name = SITE_CONFIG.name,
    description = SITE_CONFIG.description,
    path = '',
  }: {
    name?: string;
    description?: string;
    path?: string;
  } = {}) => ({
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    '@id': `${SITE_CONFIG.url}${path || '/'}#application`,
    isPartOf: { '@id': `${SITE_CONFIG.url}/#website` },
    publisher: { '@id': `${SITE_CONFIG.url}/#organization` },
    name,
    url: `${SITE_CONFIG.url}${path}`,
    description,
    applicationCategory: 'DeveloperApplication',
    operatingSystem: 'Any',
    offers: {
      '@type': 'Offer',
      price: '0',
      priceCurrency: 'USD',
    },
    featureList: [
      'Browser fingerprinting',
      'Canvas fingerprinting',
      'WebGL fingerprinting',
      'Privacy testing',
      'API access',
    ],
  }),

  /**
   * Generate SoftwareApplication schema (SDK)
   */
  softwareApplication: () => ({
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    name: `${SITE_CONFIG.name} SDK`,
    url: `${SITE_CONFIG.url}/docs`,
    description:
      'TypeScript SDK for integrating CreepJS fingerprinting signals in web applications.',
    applicationCategory: 'DeveloperApplication',
    operatingSystem: 'browser',
    // Script-tag install is the supported channel (npm package not yet
    // published — see LAUNCH_PLAN D2)
    installUrl: `${SITE_CONFIG.url}/sdk.js`,
    downloadUrl: `${SITE_CONFIG.url}/sdk.js`,
    offers: {
      '@type': 'Offer',
      price: '0',
      priceCurrency: 'USD',
    },
  }),

  /**
   * Generate WebPage schema for crawlable tool, guide, and docs pages
   */
  webPage: ({
    name,
    description,
    path,
  }: {
    name: string;
    description: string;
    path: string;
  }) => ({
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    '@id': `${SITE_CONFIG.url}${path}#webpage`,
    publisher: { '@id': `${SITE_CONFIG.url}/#organization` },
    ...((path === '/' || path === '/checker' || path === '/docs') && {
      dateModified: GUIDE_DATE,
    }),
    ...((path === '/' || path === '/checker') && {
      mainEntity: { '@id': `${SITE_CONFIG.url}${path}#application` },
    }),
    name,
    description,
    url: `${SITE_CONFIG.url}${path}`,
    isPartOf: { '@id': `${SITE_CONFIG.url}/#website` },
  }),

  /**
   * Generate CollectionPage schema for crawlable route hubs
   */
  collectionPage: ({
    name,
    description,
    path,
  }: {
    name: string;
    description: string;
    path: string;
  }) => ({
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name,
    description,
    url: `${SITE_CONFIG.url}${path}`,
    isPartOf: { '@id': `${SITE_CONFIG.url}/#website` },
  }),

  /**
   * Generate TechArticle schema for fingerprinting explainer pages
   */
  techArticle: ({
    headline,
    description,
    path,
    keywords,
  }: {
    headline: string;
    description: string;
    path: string;
    keywords?: string[];
  }) => ({
    '@context': 'https://schema.org',
    '@type': 'TechArticle',
    headline,
    description,
    url: `${SITE_CONFIG.url}${path}`,
    keywords,
    about: 'Browser fingerprinting',
    publisher: {
      '@type': 'Organization',
      '@id': `${SITE_CONFIG.url}/#organization`,
      name: SITE_CONFIG.name,
      url: SITE_CONFIG.url,
      logo: `${SITE_CONFIG.url}/icon-512.png`,
    },
  }),

  /**
   * Generate ItemList schema for visible index hubs
   */
  itemList: (
    items: Array<{
      name: string;
      description?: string;
      url: string;
    }>
  ) => ({
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      description: item.description,
      url: item.url,
    })),
  }),

  /**
   * Generate BreadcrumbList schema
   */
  breadcrumb: (items: Array<{ name: string; url: string }>) => ({
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      item: item.url,
    })),
  }),
};
