'use client';

import * as React from 'react';
import { Button, type ButtonProps } from '../ui/button';

export interface CopyButtonProps extends Omit<ButtonProps, 'children' | 'onClick' | 'value'> {
  /** The text to copy. */
  value: string;
  label?: string;
  copiedLabel?: string;
  /** Shows when the browser refuses the clipboard. */
  failedLabel?: string;
}

/** Copies `value`, and says for a moment whether it worked. */
export function CopyButton({
  value,
  label = 'Copy',
  copiedLabel = 'Copied',
  failedLabel = 'Not copied',
  variant = 'outline',
  ...props
}: CopyButtonProps): React.ReactElement {
  const [result, setResult] = React.useState<'copied' | 'failed' | null>(null);

  React.useEffect(() => {
    if (!result) return;
    const timer = setTimeout(() => setResult(null), result === 'copied' ? 1400 : 3000);
    return () => clearTimeout(timer);
  }, [result]);

  return (
    <Button
      aria-live="polite"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(value);
          setResult('copied');
        } catch {
          setResult('failed');
        }
      }}
      variant={variant}
      {...props}
    >
      {result === 'copied' ? copiedLabel : result === 'failed' ? failedLabel : label}
    </Button>
  );
}
