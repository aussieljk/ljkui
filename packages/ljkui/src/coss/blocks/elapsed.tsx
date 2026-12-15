'use client';

import * as React from 'react';
import { formatDuration } from '../lib/time';
import { cn } from '../lib/utils';

export interface ElapsedProps extends React.ComponentProps<'span'> {
  /** When it started, in Unix milliseconds. */
  since: number;
}

/** How long something has been running, counting up each second: `45s`, `1m 5s`, `15h 27m`. */
export function Elapsed({ since, className, ...props }: ElapsedProps): React.ReactElement {
  const [now, setNow] = React.useState(() => Date.now());
  React.useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  return (
    <span className={cn('tabular-nums', className)} suppressHydrationWarning {...props}>
      {formatDuration(now - since)}
    </span>
  );
}
