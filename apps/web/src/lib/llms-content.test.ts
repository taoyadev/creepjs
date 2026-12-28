import { describe, expect, it } from 'vitest';
import { FINGERPRINT_TECHNIQUES, STATIC_SEO_ROUTES } from './seo-routes';
import {
  LLMS_FULL_PATH,
  PRODUCT_IDENTITY_TEXT,
  buildLlmsIndex,
  taskMarkdown,
} from './llms-content';

describe('llms navigation index', () => {
  it('lists every non-legal route and every signal mirror exactly once', () => {
    const output = buildLlmsIndex();
    const publicRoutes = STATIC_SEO_ROUTES.filter(
      (route) => route.section !== 'legal'
    );

    for (const route of publicRoutes) {
      expect(output).toContain(`https://creepjs.org${route.path}`);
    }
    for (const signal of FINGERPRINT_TECHNIQUES) {
      expect(
        output
          .split('\n')
          .filter(
            (line) =>
              line ===
              `  - HTML: https://creepjs.org/fingerprint/${signal.slug}`
          )
      ).toHaveLength(1);
      expect(
        output
          .split('\n')
          .filter(
            (line) =>
              line ===
              `  - Markdown: https://creepjs.org/content/fingerprints/${signal.slug}.md`
          )
      ).toHaveLength(1);
    }

    const categories = [
      ...new Set(FINGERPRINT_TECHNIQUES.map((signal) => signal.category)),
    ];
    const groupedSignals = categories.flatMap((category) =>
      FINGERPRINT_TECHNIQUES.filter((signal) => signal.category === category)
    );
    const htmlPositions = groupedSignals.map((signal) =>
      output.indexOf(`- HTML: https://creepjs.org/fingerprint/${signal.slug}`)
    );
    expect(htmlPositions).toEqual([...htmlPositions].sort((a, b) => a - b));

    expect(
      output.match(
        /- Markdown: https:\/\/creepjs\.org\/content\/fingerprints\//g
      )
    ).toHaveLength(FINGERPRINT_TECHNIQUES.length);
    expect(output).toContain(`https://creepjs.org${LLMS_FULL_PATH}`);
  });

  it('credits the independent tool and explains what an assistant can read', () => {
    const output = buildLlmsIndex();

    expect(output).toContain(PRODUCT_IDENTITY_TEXT);
    expect(output).toMatch(/^# CreepJS\n/);
    expect(output).not.toMatch(/official (?:site|source)/i);
    expect(output).toContain('Cite CreepJS');
    expect(output).toContain('https://creepjs.org/checker.md');
    expect(output).toContain('https://creepjs.org/docs.md');
    expect(output).toContain('Compare with population');
    expect(output).toContain('repeat submissions');
    expect(output).toContain('20 matches');
    expect(output).toContain('90% rarity');
    expect(output).toContain('POST /v1/fingerprint');
    expect(output).toContain('GET /v1/stats/uniqueness');
    expect(output).toContain('cannot measure');
    expect(output).not.toMatch(/guarantee|improve rankings|citation score/i);
  });
  it('keeps guides usable without a live scan, credentials or a report URL', () => {
    for (const path of ['/', '/checker', '/docs'] as const) {
      const guide = taskMarkdown(path);
      expect(guide).toContain(`[Canonical page](https://creepjs.org${path})`);
      expect(guide).toContain(PRODUCT_IDENTITY_TEXT);
      expect(guide).toContain('cannot measure your browser or IP');
      expect(guide).not.toMatch(/\?(?:canvas|fp|token)=/i);
      expect(guide).toContain('public IP lookup runs only when you request it');
      if (path === '/checker') {
        expect(guide).toContain('page memory by default');
        expect(guide).toContain('“Enable saving”');
        expect(guide).toContain('“Clear All” with saving enabled');
      }
      if (path === '/') continue;
      expect(guide).toContain('10% match share and 90% rarity');
      expect(guide).toContain('submissions and those missing a trait');
      expect(guide).toContain('unknown, never zero');
      expect(guide).toContain('Retry-After');
    }
  });
});
