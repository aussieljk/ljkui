'use client';

import * as React from 'react';
import { Button, type ButtonProps } from '../ui/button';

export interface ConfirmButtonProps {
  label: string;
  /** The text of the second press. Defaults to `label`. */
  confirmLabel?: string;
  cancelLabel?: string;
  onConfirm: () => void;
  loading?: boolean;
  disabled?: boolean;
  size?: ButtonProps['size'];
}

/** For a change that cannot be undone: the first press asks, the second one does it. */
export function ConfirmButton({
  label,
  confirmLabel = label,
  cancelLabel = 'Cancel',
  onConfirm,
  loading = false,
  disabled,
  size,
}: ConfirmButtonProps): React.ReactElement {
  const [asking, setAsking] = React.useState(false);
  if (!asking && !loading) {
    return (
      <Button disabled={disabled} onClick={() => setAsking(true)} size={size} variant="outline">
        {label}
      </Button>
    );
  }
  return (
    <span className="inline-flex flex-wrap items-center gap-2">
      <Button
        disabled={disabled}
        loading={loading}
        onClick={() => {
          setAsking(false);
          onConfirm();
        }}
        size={size}
        variant="destructive-outline"
      >
        {confirmLabel}
      </Button>
      <Button
        // Focus lands on the safe choice: the button that was pressed is gone.
        autoFocus
        disabled={loading || disabled}
        onClick={() => setAsking(false)}
        size={size}
        variant="outline"
      >
        {cancelLabel}
      </Button>
    </span>
  );
}
