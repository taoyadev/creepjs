import type { MetadataRoute } from 'next';
import { languagesFor } from '../lib/locales';
import { SITE_CONFIG } from '../lib/metadata';
import {
  INDEXABLE_ROUTES,
  LAST_SEO_UPDATE,
  absoluteUrl,
  type SeoRoute,
} from '../lib/seo-routes';

export const dynamic = 'force-static';

/**
 * Generate sitemap.xml for CreepJS - Browser Fingerprinting Platform
 *
 * Keep this wired to the route registry so indexable pages, internal-link
 * hubs, and sitemap output do not drift apart.
 */
export default function sitemap(): MetadataRoute.Sitemap {
  return INDEXABLE_ROUTES.map((route: SeoRoute) => ({
    url: absoluteUrl(route.path),
    ...(languagesFor(route.path, SITE_CONFIG.url) && {
      alternates: { languages: languagesFor(route.path, SITE_CONFIG.url) },
    }),
    lastModified: route.lastModified ?? LAST_SEO_UPDATE,
    changeFrequency: route.changeFrequency,
    priority: route.priority,
  }));
}
