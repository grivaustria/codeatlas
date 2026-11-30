import { Home, UserRound, type LucideIcon } from 'lucide-react';

export type NavItem = {
  label: string;
  to: string;
  icon: LucideIcon;
  /** Shown only to signed-in users. */
  requiresAuth?: boolean;
  /** Not built yet: shown disabled with this note (never a mock page). */
  comingSoon?: string;
};

/** The sidebar, top to bottom. Add one entry per screen. */
export const NAV_ITEMS: NavItem[] = [
  { label: 'Home', to: '/', icon: Home },
  { label: 'Account', to: '/account', icon: UserRound, requiresAuth: true },
];
