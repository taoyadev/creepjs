import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { LiveIpCard } from './LiveIpCard';

describe('LiveIpCard', () => {
  it('reserves its card and offers an explicit lookup without announcing a request', () => {
    const html = renderToStaticMarkup(<LiveIpCard />);

    expect(html).toContain('min-h-[22rem]');
    expect(html).toContain('Check my IP');
    expect(html).toContain('separate network request');
    expect(html).not.toContain('Loading public IP summary');
    expect(html).toContain('href="/ip"');
    expect(html).not.toContain('0.0.0.0');
  });
});
