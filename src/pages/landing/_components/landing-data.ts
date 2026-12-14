/**
 * Built-in sample content for the landing page's feature demos. Nothing here is a real asset: the demos
 * illustrate how the editor, props panel and versions behave. Real Public assets come from the API.
 */

export const HERO_FACTS = [
  { label: 'Asset types', value: '4' },
  { label: 'Doc sections', value: '11' },
  { label: 'Preview sizes', value: '5' },
  { label: 'Versions overwritten', value: '0' },
] as const;

export const SECTION_LINKS = [
  { href: '#library', label: 'Library' },
  { href: '#preview', label: 'Live preview' },
  { href: '#versions', label: 'Versions' },
  { href: '#features', label: 'Features' },
] as const;

export const DEMO_VARIANTS = ['primary', 'secondary', 'ghost'] as const;
export type DemoVariant = (typeof DEMO_VARIANTS)[number];

export const DEMO_SIZES = ['sm', 'md', 'lg'] as const;
export type DemoSize = (typeof DEMO_SIZES)[number];

export const DEMO_TONES = [
  { id: 'primary', label: 'Indigo' },
  { id: 'info', label: 'Teal' },
  { id: 'neutral', label: 'Neutral' },
] as const;
export type DemoTone = (typeof DEMO_TONES)[number]['id'];

export const DEMO_VIEWPORTS = [
  { id: 'desktop', label: 'Desktop', width: 'w-full', caption: 'Desktop · 1280 px' },
  { id: 'tablet', label: 'Tablet', width: 'w-3/4', caption: 'Tablet · 768 px' },
  { id: 'mobile', label: 'Mobile', width: 'w-1/2', caption: 'Mobile · 375 px' },
] as const;
export type DemoViewport = (typeof DEMO_VIEWPORTS)[number]['id'];

export type DemoProps = {
  label: string;
  variant: DemoVariant;
  size: DemoSize;
  tone: DemoTone;
  disabled: boolean;
};

export const INITIAL_DEMO_PROPS: DemoProps = {
  label: 'Save changes',
  variant: 'primary',
  size: 'md',
  tone: 'primary',
  disabled: false,
};

export const BUTTON_SOURCE = `import { cva, type VariantProps } from 'class-variance-authority';

const buttonVariants = cva('btn', {
  variants: {
    variant: { primary: 'btn-primary', secondary: 'btn-secondary', ghost: 'btn-ghost' },
    size: { sm: 'btn-sm', md: 'btn-md', lg: 'btn-lg' },
    tone: { primary: 'tone-primary', info: 'tone-info', neutral: 'tone-neutral' },
  },
  defaultVariants: { variant: 'primary', size: 'md', tone: 'primary' },
});

type ButtonProps = React.ComponentProps<'button'> & VariantProps<typeof buttonVariants>;

export const Button = ({ variant, size, tone, className, ...props }: ButtonProps) => (
  <button className={buttonVariants({ variant, size, tone, className })} {...props} />
);`;

/** The preview file the props panel writes, the way the editor's Props panel exports JSX. */
export const previewSource = ({ label, variant, size, tone, disabled }: DemoProps) => {
  const attrs = [`variant="${variant}"`, `size="${size}"`];
  if (tone !== 'primary') attrs.push(`tone="${tone}"`);
  if (disabled) attrs.push('disabled');
  return `import { Button } from './button';

const Preview = () => (
  <Button ${attrs.join(' ')}>
    ${label.trim() || 'Button'}
  </Button>
);

export default Preview;`;
};

export type DiffLine = { sign: '+' | '-' | ' '; text: string };

export type DemoVersion = {
  id: string;
  kind: 'major' | 'minor' | 'patch' | 'first';
  date: string;
  note: string;
  diff: DiffLine[];
};

export const DEMO_VERSIONS: DemoVersion[] = [
  {
    id: '2.0.0',
    kind: 'major',
    date: '28 Nov 2026',
    note: 'Renamed tone to variant and removed the outline style.',
    diff: [
      { sign: ' ', text: '  variants: {' },
      { sign: '-', text: "    tone: { solid: 'btn-solid', outline: 'btn-outline' }," },
      { sign: '+', text: "    variant: { primary: 'btn-primary', ghost: 'btn-ghost' }," },
      { sign: ' ', text: "    size: { sm: 'btn-sm', md: 'btn-md', lg: 'btn-lg' }," },
    ],
  },
  {
    id: '1.2.0',
    kind: 'minor',
    date: '02 Oct 2026',
    note: 'Added a loading state that sets aria-busy.',
    diff: [
      { sign: '-', text: '  <button className={buttonVariants({ tone, size })} {...props} />' },
      { sign: '+', text: '  <button aria-busy={loading} disabled={loading || props.disabled}' },
      { sign: '+', text: '    className={buttonVariants({ tone, size })} {...props} />' },
    ],
  },
  {
    id: '1.1.0',
    kind: 'minor',
    date: '19 Aug 2026',
    note: 'Added the large size.',
    diff: [
      { sign: '-', text: "    size: { sm: 'btn-sm', md: 'btn-md' }," },
      { sign: '+', text: "    size: { sm: 'btn-sm', md: 'btn-md', lg: 'btn-lg' }," },
    ],
  },
  {
    id: '1.0.0',
    kind: 'first',
    date: '04 Jul 2026',
    note: 'First version.',
    diff: [
      { sign: '+', text: "const buttonVariants = cva('btn', { variants: { tone, size } });" },
      { sign: '+', text: 'export const Button = (props: ButtonProps) => <button {...props} />;' },
    ],
  },
];

export const BUMPS = ['patch', 'minor', 'major'] as const;
export type Bump = (typeof BUMPS)[number];

/** Next semver for a bump: 2.0.0 → patch 2.0.1, minor 2.1.0, major 3.0.0. */
export const bumpVersion = (version: string, bump: Bump) => {
  const [major = 0, minor = 0, patch = 0] = version.split('.').map(Number);
  if (bump === 'major') return `${major + 1}.0.0`;
  if (bump === 'minor') return `${major}.${minor + 1}.0`;
  return `${major}.${minor}.${patch + 1}`;
};
