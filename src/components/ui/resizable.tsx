import type { ComponentProps } from 'react';
import { Group, Panel, Separator } from 'react-resizable-panels';
import { cn } from '@/utils/cn';

// shadcn-style wrapper around react-resizable-panels v4 (D-19). Layouts are `{ panelId: percent }`;
// a numeric size is pixels and a string size is a percentage ("20" = 20%).

export function ResizablePanelGroup({ className, ...props }: ComponentProps<typeof Group>) {
  return (
    <Group
      className={cn('flex h-full w-full data-[orientation=vertical]:flex-col', className)}
      {...props}
    />
  );
}

export function ResizablePanel({ className, ...props }: ComponentProps<typeof Panel>) {
  return <Panel className={cn('min-h-0 min-w-0', className)} {...props} />;
}

type ResizableHandleProps = ComponentProps<typeof Separator> & {
  /** The orientation of the group this handle splits. */
  orientation: 'horizontal' | 'vertical';
};

/** Keyboard accessible (arrow keys) through the library; the visible line widens on focus and hover. */
export function ResizableHandle({ className, orientation, ...props }: ResizableHandleProps) {
  return (
    <Separator
      className={cn(
        'bg-border hover:bg-primary/40 focus-visible:bg-primary relative shrink-0 transition-colors outline-none',
        orientation === 'horizontal' ? 'w-px cursor-col-resize' : 'h-px cursor-row-resize',
        className
      )}
      {...props}
    />
  );
}
