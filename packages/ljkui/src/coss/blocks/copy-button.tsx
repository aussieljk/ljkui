'use client';

import * as React from 'react';
import { Button, type ButtonProps } from '../ui/button';

export interface CopyButtonProps extends Omit<ButtonProps, 'children' | 'onClick' | 'value'> {
  /** The text to copy. */
  value: string;
  label?: string;
  copiedLabel?: string;
}

/** Copies `value`, and says so for a moment. */
export function CopyButton({
  value,
  label = 'Copy',
  copiedLabel = 'Copied',
  variant = 'outline',
  ...props
}: CopyButtonProps): React.ReactElement {
  const [copied, setCopied] = React.useState(false);

  React.useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 1400);
    return () => clearTimeout(timer);
  }, [copied]);

  return (
    <Button
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(value);
          setCopied(true);
        } catch {
          // The browser refused the clipboard, so the label stays as it is.
        }
      }}
      variant={variant}
      {...props}
    >
      {copied ? copiedLabel : label}
    </Button>
  );
}
