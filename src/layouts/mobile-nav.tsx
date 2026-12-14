import { Link } from '@tanstack/react-router';
import { Menu, X } from 'lucide-react';
import { Dialog as DialogPrimitive } from 'radix-ui';
import { useState, type ReactNode } from 'react';
import { BrandMark } from '@/components/shared/brand-mark';
import { Button } from '@/components/ui/button';
import type { NavItem } from './nav-items';

type MobileNavProps = {
  items: NavItem[];
  /** Pinned below the links (the account action). */
  footer?: ReactNode;
};

/**
 * Phone navigation (below md): a menu button that opens the full, labelled sidebar as a drawer from the left.
 * Radix Dialog gives the focus trap, Escape to close and focus return to the menu button.
 */
export const MobileNav = ({ items, footer }: MobileNavProps) => {
  const [open, setOpen] = useState(false);

  return (
    <DialogPrimitive.Root open={open} onOpenChange={setOpen}>
      <DialogPrimitive.Trigger asChild>
        <Button variant="ghost" size="icon" className="size-11 md:hidden" aria-label="Open menu">
          <Menu aria-hidden />
        </Button>
      </DialogPrimitive.Trigger>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="data-[state=open]:animate-in data-[state=open]:fade-in-0 fixed inset-0 z-50 bg-black/50 md:hidden" />
        <DialogPrimitive.Content
          aria-describedby={undefined}
          className="border-sidebar-border bg-sidebar text-sidebar-foreground data-[state=open]:animate-in data-[state=open]:slide-in-from-left fixed inset-y-0 left-0 z-50 flex w-72 max-w-[85vw] flex-col border-r shadow-lg outline-none md:hidden"
        >
          <div className="flex h-14 items-center justify-between pr-2 pl-4">
            <DialogPrimitive.Title className="flex items-center gap-2 font-semibold">
              <BrandMark size={24} />
              CodeAtlas
            </DialogPrimitive.Title>
            <DialogPrimitive.Close asChild>
              <Button variant="ghost" size="icon" className="size-11" aria-label="Close menu">
                <X aria-hidden />
              </Button>
            </DialogPrimitive.Close>
          </div>
          <nav
            aria-label="Main navigation"
            className="flex flex-1 flex-col gap-1 overflow-y-auto px-2 pb-4"
          >
            {items.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                disabled={Boolean(item.comingSoon)}
                title={item.comingSoon}
                onClick={() => setOpen(false)}
                className="hover:bg-sidebar-accent data-[status=active]:bg-sidebar-accent data-[status=active]:text-sidebar-accent-foreground focus-visible:ring-ring/50 flex min-h-11 items-center gap-3 rounded-md px-3 text-base outline-none focus-visible:ring-[3px] aria-disabled:opacity-50 data-[status=active]:font-medium"
              >
                <item.icon className="size-5 shrink-0" aria-hidden />
                {item.label}
              </Link>
            ))}
          </nav>
          {footer ? (
            <div className="border-sidebar-border border-t p-2" onClick={() => setOpen(false)}>
              {footer}
            </div>
          ) : null}
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
};
