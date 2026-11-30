import {
  Anchor,
  BookOpen,
  Code,
  FolderTree,
  FunctionSquare,
  LayoutDashboard,
  LayoutTemplate,
  Settings,
  SquareTerminal,
  Tags,
  type LucideIcon,
} from 'lucide-react';

export type NavItem = {
  label: string;
  to: string;
  icon: LucideIcon;
  /** Shown only to signed-in users. */
  requiresAuth?: boolean;
  /** Not built yet: shown disabled with this note (never a mock page). */
  comingSoon?: string;
};

/** The sidebar, top to bottom (FR-NAV-01). */
export const NAV_ITEMS: NavItem[] = [
  { label: 'Dashboard', to: '/', icon: LayoutDashboard },
  { label: 'Components', to: '/library/components', icon: LayoutTemplate },
  { label: 'Utilities', to: '/library/utilities', icon: FunctionSquare },
  { label: 'Custom Hooks', to: '/library/hooks', icon: Anchor },
  { label: 'Snippets', to: '/library/snippets', icon: Code },
  { label: 'Documentation', to: '/documentation', icon: BookOpen, comingSoon: 'Coming in Phase 2' },
  {
    label: 'Scratch Workspace',
    to: '/scratch',
    icon: SquareTerminal,
    requiresAuth: true,
    comingSoon: 'Coming in Phase 5',
  },
  { label: 'Categories', to: '/categories', icon: FolderTree },
  { label: 'Tags', to: '/tags', icon: Tags, requiresAuth: true, comingSoon: 'Coming in Phase 2' },
  { label: 'Settings', to: '/settings', icon: Settings, requiresAuth: true },
];
