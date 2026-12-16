import * as React from 'react';

const SCRIPT = `(()=>{var m=matchMedia("(prefers-color-scheme: dark)"),s=()=>document.documentElement.classList.toggle("dark",m.matches);s();m.addEventListener("change",s)})()`;

export interface SystemThemeProps {
  /** For a page with a content security policy. */
  nonce?: string;
}

/**
 * Follows the system's light or dark mode. Put it first in `<body>`, with `suppressHydrationWarning`
 * on `<html>`. It runs before the page paints, so a dark page never flashes light.
 */
export function SystemTheme({ nonce }: SystemThemeProps): React.ReactElement {
  return <script dangerouslySetInnerHTML={{ __html: SCRIPT }} nonce={nonce} suppressHydrationWarning />;
}
