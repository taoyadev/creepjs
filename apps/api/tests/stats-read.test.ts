import { env } from 'cloudflare:workers';
import { reset, runInDurableObject } from 'cloudflare:test';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { StatsCounter } from '../src/durable/StatsCounter';
import app from '../src/index';
import type { Env } from '../src/types';
import { recordUniquenessStats } from '../src/services/uniqueness';

const bindings = env as unknown as Env['Bindings'];
const total = 'fpstats:v1:total';
const canvas = 'fpstats:v1:canvas:sample';
const endpoint = 'https://example.test/v1/stats/uniqueness';

function persistedCounts() {
  const stats = bindings.STATS.get(bindings.STATS.idFromName('fpstats:v1'));
  return runInDurableObject(stats, async (_, state) =>
    Object.fromEntries(await state.storage.list<number>())
  );
}

describe('read-only stats storage', () => {
  beforeEach(async () => {
    await reset();
  });

  it('bounds legacy lookups and only writes on increment', async () => {
    const stats = bindings.STATS.get(bindings.STATS.idFromName('fpstats:v1'));
    await runInDurableObject(stats, async (_, state) => {
      const counter = new StatsCounter(state, bindings);
      const keys = [total, canvas, 'fonts', 'screen', 'timezone', 'webgl'];
      const run = (op: 'read' | 'increment') =>
        counter.fetch(
          new Request('https://example.test/', {
            method: 'POST',
            body: JSON.stringify({ op, keys: [...keys, canvas] }),
          })
        );
      const kv = vi.spyOn(bindings.FP_STATS, 'get');
      const get = vi.spyOn(state.storage, 'get');
      const put = vi.spyOn(state.storage, 'put');
      try {
        await run('read');
        expect(get).toHaveBeenCalledTimes(1);
        expect(kv).toHaveBeenCalledTimes(6);
        expect(put).not.toHaveBeenCalled();
        await run('increment');
        expect(put).toHaveBeenCalledTimes(1);
        kv.mockClear();
        await run('read');
        expect(kv).not.toHaveBeenCalled();
        expect(put).toHaveBeenCalledTimes(1);
      } finally {
        vi.restoreAllMocks();
      }
    });
  });

  it('leaves missing keys absent, including concurrent cold lookups and irrelevant parameters', async () => {
    const responses = await Promise.all(
      [
        '',
        '?ignored=true',
        '?canvas=sample&webgl=demo&fonts=0&timezone=UTC&screen=800x600@1.0',
      ].map((query) =>
        Promise.resolve(app.fetch(new Request(endpoint + query), bindings))
      )
    );
    for (const response of responses) {
      expect(response.status).toBe(200);
      expect(response.headers.get('Cache-Control')).toBe('private, no-store');
      expect(await response.json()).toMatchObject({ totalSamples: 0 });
    }
    expect(await persistedCounts()).toEqual({});
  });

  it('keeps quota enforcement separate and rejects non-numeric font counts', async () => {
    const limited = { ...bindings, STATS_DAILY_PER_IP: '1' };
    const query = () =>
      app.fetch(new Request(endpoint + '?fonts=37bad&canvas=%20'), limited);
    const first = await query();
    expect(first.status).toBe(200);
    expect(await first.json()).toMatchObject({ estimates: {} });
    const blocked = await query();
    expect(blocked.status).toBe(429);
    expect(blocked.headers.get('Retry-After')).toBeTruthy();
    expect(blocked.headers.get('Cache-Control')).toBe('private, no-store');
    expect(await persistedCounts()).toEqual({});
  });

  it.each([
    [19, 19],
    [200, 19],
    [200, 20],
  ])(
    'keeps legacy %i/%i reads transient until a real increment',
    async (samples, matches) => {
      await bindings.FP_STATS.put(total, String(samples));
      await bindings.FP_STATS.put(canvas, String(matches));
      const hidden = samples < 20 || matches < 20;
      for (let n = 0; n < 2; n++) {
        const response = await app.fetch(
          new Request(endpoint + '?canvas=sample'),
          bindings
        );
        expect(response.status).toBe(200);
        expect(await response.json()).toMatchObject({
          totalSamples: samples,
          kAnonThreshold: 20,
          estimates: {
            canvas: {
              suppressed: hidden,
              sampleSize: hidden ? null : matches,
              rarity: hidden ? null : 0.1,
            },
          },
        });
      }
      expect(await persistedCounts()).toEqual({});
      await recordUniquenessStats({ canvas: { hash: 'sample' } }, bindings);
      const after = { [total]: samples + 1, [canvas]: matches + 1 };
      expect(await persistedCounts()).toEqual(after);
      expect(await bindings.FP_STATS.get(canvas)).toBe(String(matches));
      const warm = await app.fetch(
        new Request(endpoint + '?canvas=sample&fonts=0'),
        bindings
      );
      expect(await warm.json()).toMatchObject({
        totalSamples: samples + 1,
        estimates: {
          canvas: { sampleSize: matches + 1 },
          fonts: { suppressed: true, rarity: null },
        },
      });
      expect(await persistedCounts()).toEqual(after);
    }
  );

  it.each([
    ['200', '21bad'],
    ['200', '201'],
    ['-1', '0'],
  ])(
    'fails closed on invalid historical counts %s/%s',
    async (samples, matches) => {
      await bindings.FP_STATS.put(total, samples);
      await bindings.FP_STATS.put(canvas, matches);
      const result = await app.fetch(
        new Request(endpoint + '?canvas=sample'),
        bindings
      );
      expect(result.status).toBeGreaterThanOrEqual(500);
      expect(await result.json()).not.toHaveProperty('estimates');
      expect(await persistedCounts()).toEqual({});
    }
  );
});
