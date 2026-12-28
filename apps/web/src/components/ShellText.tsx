'use client';

import { useMessages } from '@/lib/i18n';
import en from '@/messages/en/shell.json';

type TextKey = {
  [K in keyof typeof en]: (typeof en)[K] extends string ? K : never;
}[keyof typeof en];

export function ShellText({ name }: { name: TextKey }) {
  return <>{useMessages('shell', en)[name]}</>;
}
