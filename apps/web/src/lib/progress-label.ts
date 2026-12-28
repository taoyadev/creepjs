'use client';

import { collectorManifest } from '@creepjs/core/manifest';
import cards from '@/messages/en/cards.json';
import shell from '@/messages/en/shell.json';
import { useMessages } from './i18n';
import { interpolate } from './messages';

export function useProgressLabel(label: string) {
  const { collectors } = useMessages('cards', cards);
  const t = useMessages('shell', shell);
  if (label === 'Initializing...') return t.initializing;
  if (label === 'Complete') return t.complete;
  const name = label.replace(/ complete$/, '');
  const match = collectorManifest.find((entry) => entry.label === name);
  const localized = match
    ? collectors[match.key as keyof typeof collectors]
    : name;
  return label === name
    ? localized
    : interpolate(t.finished, { name: localized });
}
