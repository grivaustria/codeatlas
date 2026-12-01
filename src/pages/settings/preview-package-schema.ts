import { z } from 'zod';

// Mirrors the server's rules (PackageRules, PreviewTemplate.WithPackages). The server checks again.

const NPM_NAME = /^(?=.{1,214}$)(@[a-z0-9-~][a-z0-9-._~]*\/)?[a-z0-9-~][a-z0-9-._~]*$/;
const VERSION_RANGE = /^[0-9A-Za-z.^~<>=*|\-+ [\](),]{1,64}$/;

export const PACKAGE_TEMPLATES = [
  { id: 'react-ts', label: 'React (TypeScript)' },
  { id: 'vanilla-ts', label: 'TypeScript (console)' },
] as const;

export const previewPackageSchema = z.object({
  template: z.enum(['react-ts', 'vanilla-ts']),
  packageName: z
    .string()
    .trim()
    .regex(NPM_NAME, 'Enter a valid npm package name (lower case, optional @scope/).'),
  versionRange: z
    .string()
    .trim()
    .regex(VERSION_RANGE, 'Use a version range such as ^1.2.0 (at most 64 characters).'),
});

export type PreviewPackageValues = z.infer<typeof previewPackageSchema>;
