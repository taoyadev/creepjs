'use client';

import React, { useEffect, useState } from 'react';
import { useMessages } from '@/lib/i18n';
import en from '@/messages/en/checker.json';
import { cn } from '@/lib/utils';

const SECTIONS = [
  'scan',
  'trust',
  'history',
  'what-does-the-checker-report',
  'signals',
  'how-it-works',
  'privacy',
] as const;

export function CheckerSectionNav() {
  const { nav } = useMessages('checker', en);
  const [activeId, setActiveId] = useState<(typeof SECTIONS)[number]>(
    SECTIONS[0]
  );

  useEffect(() => {
    if (!('IntersectionObserver' in window)) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
        if (visible) {
          setActiveId(visible.target.id as (typeof SECTIONS)[number]);
        }
      },
      {
        rootMargin: '-20% 0px -65% 0px',
        threshold: [0, 0.15, 0.4],
      }
    );

    const observed = new WeakSet<Element>();
    let found = 0;
    const observeAvailable = () => {
      for (const id of SECTIONS) {
        const element = document.getElementById(id);
        if (element && !observed.has(element)) {
          observed.add(element);
          observer.observe(element);
          found += 1;
        }
      }
      if (found === SECTIONS.length) additions.disconnect();
    };
    // The trust report and saved scans render only after the first scan
    // finishes, so pick them up when they enter the DOM.
    const additions = new MutationObserver(observeAvailable);
    additions.observe(document.getElementById('scan') ?? document.body, {
      childList: true,
      subtree: true,
    });
    observeAvailable();
    return () => {
      additions.disconnect();
      observer.disconnect();
    };
  }, []);

  return (
    <nav
      data-checker-sections=""
      aria-label={nav.name}
      className="bg-background/95 supports-[backdrop-filter]:bg-background/80 sticky top-16 z-30 border-b backdrop-blur"
    >
      <div className="container mx-auto max-w-7xl overflow-x-auto px-4 md:px-8">
        <div className="flex min-w-max gap-1 py-2">
          {SECTIONS.map((id) => {
            const active = id === activeId;
            return (
              <a
                key={id}
                href={`#${id}`}
                aria-current={active ? 'location' : undefined}
                onClick={() => setActiveId(id)}
                className={cn(
                  'focus-visible:ring-ring rounded-md px-3 py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2',
                  active
                    ? 'bg-primary/10 text-foreground'
                    : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                )}
              >
                {nav[id]}
              </a>
            );
          })}
        </div>
      </div>
    </nav>
  );
}
