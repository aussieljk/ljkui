import * as React from 'react';
import { cn } from '../lib/utils';

/**
 * A grey block while data loads. The shimmer is a `::after` layer that moves with `transform`
 * (`[data-slot="skeleton"]` in coss.css), so the GPU draws it and no frame repaints the page.
 * It stops when the system asks for reduced motion.
 */
export function Skeleton({ className, ...props }: React.ComponentProps<'div'>): React.ReactElement {
  return <div className={cn('rounded-sm', className)} data-slot="skeleton" {...props} />;
}
