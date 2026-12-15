import * as React from 'react';
import { cn } from '../lib/utils';

export interface PageHeaderProps extends Omit<React.ComponentProps<'div'>, 'title'> {
  title: React.ReactNode;
  /** Controls at the right of the title. */
  actions?: React.ReactNode;
}

/** The title row of a page. The same height with or without actions, so titles line up across pages. */
export function PageHeader({ title, actions, className, ...props }: PageHeaderProps): React.ReactElement {
  return (
    <div
      className={cn('flex min-h-9 flex-wrap items-center justify-between gap-3 sm:min-h-8', className)}
      data-slot="page-header"
      {...props}
    >
      <h1 className="min-w-0 font-heading font-semibold text-foreground text-xl">{title}</h1>
      {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
    </div>
  );
}

export interface PanelProps extends Omit<React.ComponentProps<'section'>, 'title'> {
  title?: React.ReactNode;
  actions?: React.ReactNode;
}

/** One section of a page: flat, with a line above it. */
export function Panel({ title, actions, className, children, ...props }: PanelProps): React.ReactElement {
  return (
    <section className={cn('flex flex-col gap-3 border-border border-t pt-4', className)} data-slot="panel" {...props}>
      {title || actions ? (
        <div className="flex flex-wrap items-center justify-between gap-3">
          {title ? <h2 className="min-w-0 font-semibold text-base text-foreground">{title}</h2> : null}
          {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
        </div>
      ) : null}
      {children}
    </section>
  );
}

export interface StatProps extends React.ComponentProps<'div'> {
  label: string;
  value: React.ReactNode;
}

/** One figure with its label. */
export function Stat({ label, value, className, ...props }: StatProps): React.ReactElement {
  return (
    <div className={cn('flex min-w-0 flex-col gap-1', className)} data-slot="stat" {...props}>
      <span className="truncate text-muted-foreground text-xs">{label}</span>
      <span className="font-semibold text-2xl text-foreground tabular-nums">{value}</span>
    </div>
  );
}

export function StatRow({ className, ...props }: React.ComponentProps<'div'>): React.ReactElement {
  return <div className={cn('grid grid-cols-2 gap-x-6 gap-y-3 sm:grid-cols-4', className)} {...props} />;
}
