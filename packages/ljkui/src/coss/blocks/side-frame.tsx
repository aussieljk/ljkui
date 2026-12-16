'use client';

import { mergeProps } from '@base-ui/react/merge-props';
import { useRender } from '@base-ui/react/use-render';
import * as React from 'react';
import { cn } from '../lib/utils';
import { Button } from '../ui/button';
import { Sheet, SheetPopup, SheetTitle, SheetTrigger } from '../ui/sheet';

export interface SideFrameProps {
  /** Names the navigation for a screen reader. */
  label: string;
  /** Top of the sidebar, and the right of the header on a phone. */
  brand?: React.ReactNode;
  /** `SidePart`s of `SideRow`s. */
  nav: React.ReactNode;
  /** Bottom of the sidebar, for example who is signed in. */
  footer?: React.ReactNode;
  /** The button that opens the sidebar on a phone. */
  menuLabel?: string;
  children: React.ReactNode;
}

/**
 * The frame of a signed-in page: a sidebar with a line at its edge, and the content beside it.
 * On a phone the sidebar is a drawer, and following a link in it closes it. The page scrolls;
 * the sidebar stays.
 */
export function SideFrame({
  label,
  brand,
  nav,
  footer,
  menuLabel = 'Menu',
  children,
}: SideFrameProps): React.ReactElement {
  const [open, setOpen] = React.useState(false);
  const sidebar = (
    <div
      className="flex h-full min-h-0 flex-col overflow-y-auto"
      // Any link closes the drawer, also one to the page that is already open.
      onClick={(event) => {
        if (event.target instanceof Element && event.target.closest('a')) setOpen(false);
      }}
    >
      {brand ? <div className="flex h-12 shrink-0 items-center px-3">{brand}</div> : null}
      <nav aria-label={label} className="flex flex-col">
        {nav}
      </nav>
      {footer ? <div className="mt-auto border-border border-t p-1">{footer}</div> : null}
    </div>
  );
  return (
    <div className="flex min-h-dvh w-full bg-background" data-slot="side-frame">
      <aside className="sticky top-0 hidden h-dvh w-60 shrink-0 border-border border-e lg:block">{sidebar}</aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-12 shrink-0 items-center justify-between gap-2 border-border border-b px-3 lg:hidden">
          <Sheet onOpenChange={setOpen} open={open}>
            <SheetTrigger render={<Button variant="outline" />}>{menuLabel}</SheetTrigger>
            <SheetPopup className="w-60" showCloseButton={false} side="left">
              <SheetTitle className="sr-only">{label}</SheetTitle>
              {sidebar}
            </SheetPopup>
          </Sheet>
          {brand}
        </header>
        <main className="flex min-w-0 flex-1 flex-col gap-4 p-4">{children}</main>
      </div>
    </div>
  );
}

/** One part of the sidebar: its rows, and a line below them. */
export function SidePart({ className, ...props }: React.ComponentProps<'div'>): React.ReactElement {
  return (
    <div
      className={cn('flex flex-col gap-0.5 border-border border-b p-1 last:border-b-0', className)}
      data-slot="side-part"
      {...props}
    />
  );
}

export interface SideRowProps extends useRender.ComponentProps<'a'> {
  current?: boolean;
  /** At the right of the row, for example a count. */
  end?: React.ReactNode;
}

/** One row of the sidebar: text only. Pass a router link with `render={<Link href="/" />}`. */
export function SideRow({
  current = false,
  end,
  className,
  children,
  render,
  ...props
}: SideRowProps): React.ReactElement {
  const defaultProps = {
    'aria-current': current ? ('page' as const) : undefined,
    children: (
      <>
        <span className="min-w-0 flex-1 truncate">{children}</span>
        {end ? <span className="text-muted-foreground text-xs tabular-nums">{end}</span> : null}
      </>
    ),
    className: cn(
      'flex h-9 w-full items-center gap-2.5 rounded-md px-2 text-base text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring lg:h-8 lg:text-sm',
      current ? 'bg-accent font-medium' : 'hover:bg-accent/50',
      className,
    ),
    'data-slot': 'side-row',
  };
  return useRender({ defaultTagName: 'a', props: mergeProps<'a'>(defaultProps, props), render });
}
