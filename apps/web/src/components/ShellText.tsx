'use client';

import { useMessages } from '@/lib/i18n';
import en from '@/messages/en/shell.json';

export function ShellText({ name }: { name: Exclude<keyof typeof en, 'nav'> }) {
  return <>{useMessages('shell', en)[name]}</>;
}
