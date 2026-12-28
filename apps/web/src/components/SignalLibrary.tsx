'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { useLocale, useMessages } from '@/lib/i18n';
import { interpolate, plural } from '@/lib/messages';
import type { FINGERPRINT_TECHNIQUES } from '@/lib/seo-routes';
import en from '@/messages/en/signals.json';

type Signal = Pick<
  (typeof FINGERPRINT_TECHNIQUES)[number],
  'slug' | 'category'
> & { aliases: readonly string[] };

const shortcuts = Object.keys(en.shortcuts) as Array<keyof typeof en.shortcuts>;

export function SignalLibrary({
  techniques,
}: {
  techniques: readonly Signal[];
}) {
  const t = useMessages('signals', en);
  const { locale, format } = useLocale();
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('all');
  const categories = useMemo(
    () => [...new Set(techniques.map((item) => item.category))].sort(),
    [techniques]
  );
  // Keep filters in the URL so Back from a signal page restores them and a
  // filtered list can be shared. The static HTML always shows every signal.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const requested = params.get('category');
    setQuery(params.get('q')?.slice(0, 100) ?? '');
    if (requested && categories.some((key) => key === requested))
      setCategory(requested);
  }, [categories]);
  // Write the URL once typing pauses: Safari throws after about 100 history
  // updates in a short window, and Next.js adds one of its own per update.
  const urlWrite = useRef<ReturnType<typeof setTimeout>>(undefined);
  const pendingWrite = useRef<(() => void) | null>(null);
  useEffect(() => () => clearTimeout(urlWrite.current), []);
  // Opening a signal must not drop a write still waiting for the pause.
  const flushUrl = () => {
    clearTimeout(urlWrite.current);
    pendingWrite.current?.();
  };
  const applyFilters = (nextQuery: string, nextCategory: string) => {
    setQuery(nextQuery);
    setCategory(nextCategory);
    clearTimeout(urlWrite.current);
    const write = () => {
      pendingWrite.current = null;
      const params = new URLSearchParams(window.location.search);
      if (nextQuery.trim()) params.set('q', nextQuery.trim());
      else params.delete('q');
      if (nextCategory !== 'all') params.set('category', nextCategory);
      else params.delete('category');
      const search = params.toString();
      window.history.replaceState(
        null,
        '',
        `${window.location.pathname}${search ? `?${search}` : ''}${window.location.hash}`
      );
    };
    // A language switch can reuse the category immediately, never the query.
    if (nextCategory !== category || !nextQuery) return write();
    pendingWrite.current = write;
    urlWrite.current = setTimeout(write, 300);
  };
  const needle = query.trim().toLowerCase();
  const visible = techniques.filter(({ slug, category: group, aliases }) => {
    if (category !== 'all' && group !== category) return false;
    if (!needle) return true;
    return [
      t.items[slug].name,
      t.items[slug].description,
      t.categories[group],
      en.items[slug].name,
      en.items[slug].description,
      slug,
      group,
      ...aliases,
    ].some((term) => term.toLowerCase().includes(needle));
  });
  const counts = {
    visible: visible.length.toLocaleString(format),
    total: plural(t.total, techniques.length, format),
  };
  return (
    <section aria-label={t.library} className="space-y-5">
      <div className="live-only bg-card space-y-4 rounded-xl border p-4 sm:p-5">
        <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_17rem]">
          <div className="min-w-0 space-y-2">
            <label className="text-sm font-semibold" htmlFor="signal-search">
              {t.search}
            </label>
            <Input
              id="signal-search"
              type="search"
              placeholder={t.hint}
              value={query}
              maxLength={100}
              onChange={(event) => applyFilters(event.target.value, category)}
              aria-describedby="signal-count"
              autoComplete="off"
            />
          </div>
          <div className="min-w-0 space-y-2">
            <label htmlFor="signal-category" className="text-sm font-semibold">
              {t.category}
            </label>
            <select
              id="signal-category"
              className="bg-background border-input h-11 w-full rounded-md border px-3 text-base md:text-sm"
              value={category}
              aria-describedby="signal-count"
              onChange={(event) => applyFilters(query, event.target.value)}
            >
              <option value="all">{t.all}</option>
              {categories.map((value) => (
                <option key={value} value={value}>
                  {t.categories[value]}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div
          role="group"
          className="flex flex-wrap gap-2"
          aria-label={t.investigations}
        >
          {shortcuts.map((value) => (
            <Button
              key={value}
              type="button"
              size="sm"
              className="max-w-full whitespace-normal"
              variant={category === value ? 'secondary' : 'outline'}
              aria-pressed={category === value}
              onClick={() => applyFilters('', value)}
            >
              {t.shortcuts[value]}
            </Button>
          ))}
          {(query || category !== 'all') && (
            <Button
              type="button"
              size="sm"
              variant="ghost"
              className="max-w-full whitespace-normal"
              onClick={() => applyFilters('', 'all')}
            >
              {t.reset}
            </Button>
          )}
        </div>
      </div>
      <p
        id="signal-count"
        className="text-muted-foreground text-sm leading-6"
        role="status"
        aria-live="polite"
      >
        {needle
          ? interpolate(t.matching, { ...counts, query: query.trim() })
          : interpolate(t.count, counts)}{' '}
        {visible.length > 0 && t.open} {locale !== 'en' && t.notice}
      </p>
      {visible.length === 0 ? (
        <div className="space-y-3 rounded-lg border p-5">
          <h2 className="font-semibold">{t.empty}</h2>
          <p className="text-muted-foreground text-sm">{t.recover}</p>
          <Button
            type="button"
            variant="outline"
            className="max-w-full whitespace-normal"
            onClick={() => applyFilters('', 'all')}
          >
            {t.showAll}
          </Button>
        </div>
      ) : (
        <div className="space-y-7">
          {categories.map((group) => {
            const items = visible.filter((item) => item.category === group);
            if (!items.length) return null;
            return (
              <section
                key={group}
                aria-label={interpolate(t.group, {
                  category: t.categories[group],
                })}
                className="space-y-3"
              >
                <h2 className="text-lg font-semibold">
                  {t.categories[group]}{' '}
                  <span className="text-muted-foreground text-sm font-normal">
                    {items.length.toLocaleString(format)}
                  </span>
                </h2>
                <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {items.map(({ slug }) => (
                    <li key={slug}>
                      <a
                        href={`/fingerprint/${slug}`}
                        hrefLang="en"
                        onClick={flushUrl}
                        className="hover:bg-muted/50 block h-full space-y-2 rounded-lg border p-4"
                      >
                        <h3 className="text-primary text-sm font-semibold">
                          {t.items[slug].name}
                        </h3>
                        {locale !== 'en' && (
                          <p className="text-muted-foreground text-xs">
                            <span lang="en">{en.items[slug].name}</span> ·{' '}
                            {t.destination}
                          </p>
                        )}
                        <p className="text-muted-foreground text-sm leading-6">
                          {t.items[slug].description}
                        </p>
                      </a>
                    </li>
                  ))}
                </ul>
              </section>
            );
          })}
        </div>
      )}
    </section>
  );
}
