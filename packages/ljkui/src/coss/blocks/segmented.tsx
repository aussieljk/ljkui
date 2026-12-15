'use client';

import { Radio as RadioPrimitive } from '@base-ui/react/radio';
import { RadioGroup as RadioGroupPrimitive } from '@base-ui/react/radio-group';
import * as React from 'react';
import { SegmentedControl, SegmentedControlItem, type SegmentedControlSize } from '../ui/segmented-control';

export interface SegmentedOption<T extends string> {
  value: T;
  label: React.ReactNode;
  disabled?: boolean;
}

export interface SegmentedProps<T extends string> {
  /** Names the group for a screen reader. */
  label: string;
  options: readonly SegmentedOption<T>[];
  value: T;
  onValueChange: (value: T) => void;
  size?: SegmentedControlSize;
  disabled?: boolean;
  className?: string;
}

/** One choice out of a few, side by side. A radio group: the arrow keys move the choice. */
export function Segmented<T extends string>({
  label,
  options,
  value,
  onValueChange,
  size = 'default',
  disabled,
  className,
}: SegmentedProps<T>): React.ReactElement {
  return (
    <SegmentedControl
      className={className}
      render={
        <RadioGroupPrimitive
          aria-label={label}
          disabled={disabled}
          onValueChange={(next) => onValueChange(next as T)}
          value={value}
        />
      }
      size={size}
    >
      {options.map((option) => (
        <RadioPrimitive.Root
          disabled={option.disabled}
          key={option.value}
          nativeButton
          render={<SegmentedControlItem />}
          value={option.value}
        >
          {option.label}
        </RadioPrimitive.Root>
      ))}
    </SegmentedControl>
  );
}
