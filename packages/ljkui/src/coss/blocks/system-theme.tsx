'use client';

import * as React from 'react';

const SCRIPT = `document.documentElement.classList.toggle("dark",matchMedia("(prefers-color-scheme: dark)").matches)`;

export interface SystemThemeProps {
  /** For a page with a content security policy. */
  nonce?: string;
}

/**
 * Follows the system's light or dark mode. Put it first in `<body>`, with `suppressHydrationWarning`
 * on `<html>`. It runs before the page paints, so a dark page never flashes light.
 */
export function SystemTheme({ nonce }: SystemThemeProps): React.ReactElement {
  // React does not run a script that it adds in the browser, as on a Next.js `notFound()` page.
  React.useLayoutEffect(() => {
    const dark = matchMedia('(prefers-color-scheme: dark)');
    const set = () => document.documentElement.classList.toggle('dark', dark.matches);
    set();
    dark.addEventListener('change', set);
    return () => dark.removeEventListener('change', set);
  }, []);
  return <script dangerouslySetInnerHTML={{ __html: SCRIPT }} nonce={nonce} suppressHydrationWarning />;
}
