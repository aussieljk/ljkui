'use client';

import { mergeProps } from '@base-ui/react/merge-props';
import { useRender } from '@base-ui/react/use-render';
import { cva, type VariantProps } from 'class-variance-authority';
import * as React from 'react';
import { cn } from '../lib/utils';

/** Shared text styles. Pick a `variant` for size/weight and `tone` for colour.
 *  Renders a sensible default tag per variant; override with `render` (Base UI style),
 *  e.g. `<Text variant="label" render={<h3 />} />`. */
export const textVariants = cva('', {
  defaultVariants: {
    tone: 'default',
    variant: 'body',
  },
  variants: {
    tone: {
      default: 'text-foreground',
      inherit: 'text-inherit',
      muted: 'text-muted-foreground',
      primary: 'text-primary-text',
      success: 'text-success-foreground',
      warning: 'text-warning-foreground',
      destructive: 'text-destructive-foreground',
    },
    variant: {
      /** The title of a page. */
      heading: 'font-heading text-lg font-semibold tracking-tight',
      /** The title of a card or a section. */
      title: 'text-sm font-semibold',
      /** Section headings and labels. */
      label: 'text-xs font-semibold',
      /** Feedback and other running text. */
      body: 'text-xs leading-relaxed',
      /** Timestamps, hints and other secondary detail. */
      caption: 'text-xs',
      /** Running text one step up, in a row or a cell. */
      small: 'text-sm',
      /** Paths, commands, ids. */
      code: 'text-xs',
      /** Inline emphasis inside body text. */
      strong: 'font-semibold',
    },
  },
});

const defaultTag = {
  heading: 'h1',
  title: 'h3',
  small: 'span',
  code: 'code',
  body: 'p',
  caption: 'span',
  label: 'span',
  strong: 'strong',
} as const;

export interface TextProps extends useRender.ComponentProps<'span'>, VariantProps<typeof textVariants> {}

export function Text({ className, variant, tone, render, ...props }: TextProps): React.ReactElement {
  const defaultProps = {
    className: cn(textVariants({ tone, variant }), className),
    'data-slot': 'text',
  };

  return useRender({
    defaultTagName: defaultTag[variant ?? 'body'],
    props: mergeProps<'span'>(defaultProps, props),
    render,
  });
}
