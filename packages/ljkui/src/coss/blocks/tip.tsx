'use client';

import * as React from 'react';
import { Button, type ButtonProps } from '../ui/button';
import { Kbd } from '../ui/kbd';
import { Tooltip, TooltipPopup, TooltipTrigger } from '../ui/tooltip';

export interface TipProps {
  label: string;
  /** The keyboard shortcut, shown after the label. */
  keys?: string;
  /** The trigger. It keeps its own `aria-label`; the tooltip only shows it. */
  children: React.ReactElement;
}

/** A tooltip on any trigger, opening with no delay. */
export function Tip({ label, keys, children }: TipProps): React.ReactElement {
  return (
    <Tooltip>
      <TooltipTrigger render={children} />
      <TooltipPopup className="flex items-center gap-1.5">
        {label}
        {keys ? <Kbd>{keys}</Kbd> : null}
      </TooltipPopup>
    </Tooltip>
  );
}

export interface IconButtonProps extends Omit<ButtonProps, 'aria-label'> {
  /** The accessible name, also shown as the tooltip. */
  label: string;
  keys?: string;
}

/** An icon-only button with its label as a tooltip. */
export function IconButton({
  label,
  keys,
  size = 'icon',
  variant = 'outline',
  ...props
}: IconButtonProps): React.ReactElement {
  return (
    <Tip label={label} keys={keys}>
      <Button aria-label={label} size={size} variant={variant} {...props} />
    </Tip>
  );
}
