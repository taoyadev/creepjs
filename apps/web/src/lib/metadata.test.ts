import { describe, expect, it } from 'vitest';

import { metadata as ipProxyPilotMetadata } from '../app/ip-lookup/how-to-tell-if-an-ip-is-a-proxy/page';
import { generateMetadata, SITE_CONFIG, structuredData } from './metadata';
import { IP_PROXY_PILOT_PATH, IP_PROXY_PILOT_ROUTE } from './seo-routes';

describe('generateMetadata', () => {
  it('uses one home brand and links supported Markdown copies only', () => {
    const home = generateMetadata({ path: '/' });
    expect(home.title).toEqual({ absolute: SITE_CONFIG.title });
    expect(home.openGraph?.title).toEqual(SITE_CONFIG.title);
    expect(home.twitter?.title).toEqual(SITE_CONFIG.title);
    for (const [path, mirror] of [
      ['/', '/index.md'],
      ['/checker', '/checker.md'],
      ['/docs', '/docs.md'],
      ['/fingerprint/canvas', '/content/fingerprints/canvas.md'],
    ]) {
      expect(generateMetadata({ path }).alternates?.types).toEqual({
        'text/markdown': SITE_CONFIG.url + mirror,
      });
    }
    expect(
      generateMetadata({ path: '/privacy' }).alternates?.types
    ).toBeUndefined();
    expect(structuredData.website()).toMatchObject({
      '@id': SITE_CONFIG.url + '/#website',
      publisher: { '@id': SITE_CONFIG.url + '/#organization' },
    });
  });

  it('generates canonical URLs and OpenGraph metadata', () => {
    const metadata = generateMetadata({
      title: 'Docs',
      description: 'Documentation hub',
      path: '/docs',
    });

    expect(metadata.title).toBe('Docs');
    expect(metadata.description).toBe('Documentation hub');
    expect(metadata.alternates?.canonical).toBe(`${SITE_CONFIG.url}/docs`);
    expect(metadata.openGraph).toMatchObject({
      url: `${SITE_CONFIG.url}/docs`,
      title: `Docs | ${SITE_CONFIG.name}`,
      images: [{ url: SITE_CONFIG.ogImage }],
    });
  });

  it('publishes unique metadata for the IP proxy pilot', () => {
    expect(ipProxyPilotMetadata.title).toBe(IP_PROXY_PILOT_ROUTE.title);
    expect(ipProxyPilotMetadata.description).toBe(
      IP_PROXY_PILOT_ROUTE.description
    );
    expect(ipProxyPilotMetadata.alternates?.canonical).toBe(
      `${SITE_CONFIG.url}${IP_PROXY_PILOT_PATH}`
    );
  });

  it('keeps organization sameAs limited to product-owned profiles', () => {
    const organization = structuredData.organization();

    expect(organization.sameAs).toEqual(SITE_CONFIG.sameAs);
    expect(organization.sameAs).toEqual([
      'https://github.com/taoyadev/creepjs',
    ]);
    expect(organization.sameAs).not.toContain(
      'https://github.com/abrahamjuliot/creepjs'
    );
  });
});
