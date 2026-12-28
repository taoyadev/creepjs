import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { type Locale, type Section } from './locales';
import type { Catalog } from './messages';

function substitutions(text: string) {
  return (text.match(/\{\w+\}/g) ?? []).sort().join(',');
}

export function validateMessages(
  expected: unknown,
  actual: unknown,
  key: string
): void {
  if (
    typeof expected === 'string' &&
    typeof actual === 'string' &&
    actual.trim() &&
    substitutions(expected) === substitutions(actual)
  )
    return;
  if (
    expected &&
    actual &&
    typeof expected === 'object' &&
    typeof actual === 'object' &&
    Array.isArray(expected) === Array.isArray(actual) &&
    Object.keys(expected).length === Object.keys(actual).length
  ) {
    for (const [field, value] of Object.entries(expected)) {
      if (!Object.hasOwn(actual, field))
        throw new Error('Missing message: ' + key + '.' + field);
      validateMessages(
        value,
        (actual as Record<string, unknown>)[field],
        key + '.' + field
      );
    }
    return;
  }
  throw new Error('Invalid message or substitution: ' + key);
}

// This module runs only in server components at export time. Client islands
// receive their route's namespaces, never the article archive.
const cache = new Map<string, Catalog[keyof Catalog]>();
export function getMessages<K extends keyof Catalog>(
  locale: Locale,
  namespace: K
): Catalog[K] {
  const key = locale + '/' + namespace;
  if (!cache.has(key)) {
    const messages: unknown = JSON.parse(
      readFileSync(join(process.cwd(), 'src/messages', key + '.json'), 'utf8')
    );
    validateMessages(
      locale === 'en' ? messages : getMessages('en', namespace),
      messages,
      key
    );
    cache.set(key, messages as Catalog[K]);
  }
  return cache.get(key) as Catalog[K];
}

const islands = {
  '': ['home', 'cards'],
  checker: ['checker', 'cards', 'history', 'network'],
  ip: ['ip'],
  fingerprint: ['signals'],
  privacy: [],
} as const satisfies Record<Section, ReadonlyArray<keyof Catalog>>;

export function routeMessages(
  locale: Locale,
  section: Section
): Partial<Catalog> {
  return Object.fromEntries(
    islands[section].map((name) => [name, getMessages(locale, name)])
  );
}
