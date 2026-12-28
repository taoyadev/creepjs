export function interpolate(
  text: string,
  values: Record<string, string | number>
): string {
  return text.replace(/\{(\w+)\}/g, (_, name: string) => {
    if (!Object.hasOwn(values, name))
      throw new Error('Missing message value: ' + name);
    return String(values[name]);
  });
}

export function plural(
  forms: Record<'one' | 'few' | 'many' | 'other', string> &
    Partial<Record<'zero' | 'two', string>>,
  count: number,
  format: string
) {
  const category = new Intl.PluralRules(format).select(count);
  return interpolate(forms[category] ?? forms.other, {
    count: new Intl.NumberFormat(format).format(count),
  });
}

export type Catalog = {
  shell: typeof import('@/messages/en/shell.json');
  checker: typeof import('@/messages/en/checker.json');
  cards: typeof import('@/messages/en/cards.json');
  network: typeof import('@/messages/en/network.json');
  history: typeof import('@/messages/en/history.json');
  home: typeof import('@/messages/en/home.json');
  ip: typeof import('@/messages/en/ip.json');
  signals: typeof import('@/messages/en/signals.json');
  privacy: typeof import('@/messages/en/privacy.json');
  meta: typeof import('@/messages/en/meta.json');
};
