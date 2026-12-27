import { env } from 'cloudflare:workers';
import {
  createExecutionContext,
  listDurableObjectIds,
  reset,
  waitOnExecutionContext,
} from 'cloudflare:test';
import { describe, expect, it } from 'vitest';
import app from '../src/index';
import { seedToken } from './utils';
import type { Env } from '../src/types';
import { verifyActiveVersion, verifyReadOnlyRoutes } from './release-checks';
import fixture from './fixtures/deploy-smoke-fingerprint.json';

const bindings = env as unknown as Env['Bindings'];
const origin = 'https://example.test';

describe('deployment contract', () => {
  // Check the pristine namespaces before the local submissions. Reset clears
  // persisted state but does not retire object IDs in the Worker test runtime.
  it('verifies the live probe methods without creating quota or statistics objects', async () => {
    await reset();
    expect(await listDurableObjectIds(bindings.QUOTA)).toHaveLength(0);
    expect(await listDurableObjectIds(bindings.STATS)).toHaveLength(0);
    await verifyReadOnlyRoutes((path, method) =>
      Promise.resolve(
        app.fetch(
          new Request(origin + path, {
            method,
            headers: { Origin: 'https://creepjs.org' },
          }),
          bindings
        )
      )
    );
    expect(await listDurableObjectIds(bindings.QUOTA)).toHaveLength(0);
    expect(await listDurableObjectIds(bindings.STATS)).toHaveLength(0);
    expect((await bindings.FP_STATS.list()).keys).toHaveLength(0);
  });

  it('keeps all three submission checks on the local Worker', async () => {
    await reset();
    const token = crypto.randomUUID();
    await seedToken(bindings, token, {
      email: 'smoke@example.test',
      createdAt: Date.now(),
      usageCount: 0,
    });
    const post = async (path: string, body: unknown, siteEvent = false) => {
      const ctx = createExecutionContext();
      const response = await app.fetch(
        new Request(origin + path, {
          method: 'POST',
          headers: siteEvent
            ? { Origin: 'https://creepjs.org', 'Content-Type': 'text/plain' }
            : { 'X-API-Token': token, 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        }),
        bindings,
        ctx
      );
      await waitOnExecutionContext(ctx);
      return response;
    };
    const fingerprint = await post('/v1/fingerprint', fixture);
    expect(fingerprint.status).toBe(200);
    const { fingerprintId } = await fingerprint.json<{
      fingerprintId: string;
    }>();
    expect(typeof fingerprintId).toBe('string');
    expect(
      fingerprintId.length > 0 && fingerprintId !== fixture.fingerprintId
    ).toBe(true);

    const event = await post(
      '/v1/events',
      {
        name: 'partner_impression',
        path: '/proxy-providers',
        props: { label: 'release-validation', section: 'partner-directory' },
      },
      true
    );
    expect(event.status).toBe(204);
    expect(await event.text()).toBe('');

    const batch = await post('/v1/ip/batch', { ips: ['not-an-ip'] });
    expect(batch.status).toBe(200);
    expect(await batch.json()).toMatchObject({
      submittedCount: 1,
      validCount: 0,
      invalidCount: 1,
      quotaCost: 1,
      results: [{ outcome: 'invalid', status: 400 }],
    });
  });

  it('requires one matching version at full traffic and rejects incomplete evidence', () => {
    const id = crypto.randomUUID();
    const receipt = 'Current Version ID: ' + id;
    const full = { version_id: id, percentage: 100 };
    const status = JSON.stringify({ versions: [full] });
    expect(verifyActiveVersion(receipt, status)).toBe(id);
    for (const output of [
      '',
      '{}',
      'invalid',
      JSON.stringify({ versions: [{ ...full, percentage: 50 }] }),
      JSON.stringify({ versions: [full, full] }),
      JSON.stringify({
        versions: [{ ...full, version_id: crypto.randomUUID() }],
      }),
    ]) {
      expect(() => verifyActiveVersion(receipt, output)).toThrow();
    }
    expect(() => verifyActiveVersion('', status)).toThrow();
    expect(() =>
      verifyActiveVersion(receipt + '\n' + receipt, status)
    ).toThrow();
  });
});
