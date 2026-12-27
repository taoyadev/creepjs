import { stripVTControlCharacters } from 'node:util';

/** Compare the Wrangler deploy receipt to the provider's active traffic split. */
export function verifyActiveVersion(
  deployOutput: string,
  statusOutput: string
) {
  const receipt = stripVTControlCharacters(deployOutput);
  const ids = [
    ...receipt.matchAll(
      /Current Version ID:\s*([a-f\d]{8}-(?:[a-f\d]{4}-){3}[a-f\d]{12})\b/gi
    ),
  ];
  let active: { versions?: Array<{ version_id: string; percentage: number }> };
  try {
    active = JSON.parse(statusOutput) as typeof active;
  } catch {
    throw new Error('Missing or invalid deployment status');
  }
  const id = ids[0]?.[1];
  if (
    !id ||
    ids.length !== 1 ||
    active?.versions?.length !== 1 ||
    active.versions[0]?.version_id !== id ||
    active.versions[0].percentage !== 100
  ) {
    throw new Error('Deploy receipt does not match the active Worker version');
  }
  return id;
}

/** The same probes run on the isolated candidate before the live gate.
 * Never GET the statistics route, which reserves lookup quota. */
export async function verifyReadOnlyRoutes(
  request: (path: string, method: 'GET' | 'OPTIONS') => Promise<Response>
) {
  for (const path of ['/', '/v1/health']) {
    const response = await request(path, 'GET');
    if (response.status !== 200) throw new Error('Worker health check failed');
    const health = await response.json<{
      status?: string;
      service?: string;
      route?: string;
    }>();
    if (
      health.status !== 'ok' ||
      health.service !== 'creepjs-api' ||
      (path !== '/' && health.route !== path)
    ) {
      throw new Error('Unexpected Worker health response');
    }
  }
  for (const path of ['/v1/fingerprint', '/v1/events']) {
    const response = await request(path, 'GET');
    if (
      response.status !== 404 ||
      (await response.json<{ error?: string }>()).error !== 'Not found'
    ) {
      throw new Error(`Unexpected GET response on ${path}`);
    }
  }
  // GET /v1/ip/:ip requires a token before it can touch quota or an upstream.
  const batch = await request('/v1/ip/batch', 'GET');
  if (
    batch.status !== 401 ||
    (await batch.json<{ error?: string }>()).error !== 'Missing API token'
  ) {
    throw new Error('The IP route did not reject an unauthenticated GET');
  }
  const preflight = await request('/v1/stats/uniqueness', 'OPTIONS');
  if (
    preflight.status !== 204 ||
    !preflight.headers
      .get('Access-Control-Allow-Methods')
      ?.split(/,\s*/)
      .includes('GET')
  ) {
    throw new Error('Statistics preflight failed');
  }
}
