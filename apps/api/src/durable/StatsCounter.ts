/**
 * Cumulative counters for the uniqueness stats (services/uniqueness.ts).
 *
 * These used to be KV read-modify-writes on every fingerprint request: up to
 * six writes, one of them to the same total key each time. KV allows about one
 * write per second per key and has no compare-and-swap, so under load the
 * writes failed (failing the request after its quota was already spent) or
 * raced and lost counts. One object serializes the increments instead, and a
 * request touches it once however many buckets it bumps.
 */

export type StatsRequest =
  | { op: 'increment'; keys: string[] }
  | { op: 'read'; keys: string[] };

export type StatsResult = Record<string, number>;

interface StatsEnv {
  /** Read legacy counts until the first actual increment persists the key. */
  FP_STATS: KVNamespace;
}

export class StatsCounter {
  private readonly state: DurableObjectState;
  private readonly env: StatsEnv;

  constructor(state: DurableObjectState, env: StatsEnv) {
    this.state = state;
    this.env = env;
  }

  async fetch(request: Request): Promise<Response> {
    const body = await request.json<StatsRequest>();
    // Storage reads yield, so concurrent increments could otherwise interleave
    // between the read and the write and drop a count.
    return this.state.blockConcurrencyWhile(async () => {
      try {
        return Response.json(await this.apply(body));
      } catch {
        // Reject the operation without breaking the input gate for other reads.
        return Response.json(
          { error: 'Statistics unavailable' },
          { status: 500 }
        );
      }
    });
  }

  private async apply(request: StatsRequest): Promise<StatsResult> {
    const keys = [...new Set(request.keys)];
    const counts = await this.load(keys);

    if (request.op === 'increment') {
      for (const key of keys) counts[key] = (counts[key] ?? 0) + 1;
      await this.state.storage.put(counts);
    }

    return counts;
  }

  /** Read through to legacy KV without materializing client-selected keys. */
  private async load(keys: string[]): Promise<StatsResult> {
    const stored = await this.state.storage.get<number>(keys);
    const counts: StatsResult = {};
    for (const key of keys) {
      let count = stored.get(key);
      if (count === undefined) {
        const raw = await this.env.FP_STATS.get(key, 'text');
        count = raw === null ? 0 : /^\d+$/.test(raw) ? Number(raw) : NaN;
      }
      if (!Number.isSafeInteger(count) || count < 0) {
        throw new Error('Invalid statistics counter');
      }
      counts[key] = count;
    }
    return counts;
  }
}
