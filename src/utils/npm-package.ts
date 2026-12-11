import type { Asset } from '@/api/assets';

const TYPES = ['component', 'hook', 'helper'];
const TECHNOLOGIES = ['react', 'typescript'];

/**
 * Whether the asset can download as an npm package (D-50): component, hook or helper on React or TypeScript.
 * The server checks again (and also needs TypeScript source and a clear entry file).
 */
export const canPackageForNpm = (asset: Pick<Asset, 'type' | 'technology'>): boolean => {
  return TYPES.includes(asset.type.code) && TECHNOLOGIES.includes(asset.technology?.code ?? '');
};
