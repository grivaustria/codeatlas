/** Templates with an npm allow-list (D-28); `static` previews have no packages. */
export type PackageTemplate = 'react-ts' | 'vanilla-ts';

export type PreviewDependency = {
  uid: string;
  template: PackageTemplate;
  packageName: string;
  versionRange: string;
  isActive: boolean;
};

export type PreviewDependencyInput = {
  template: PackageTemplate;
  packageName: string;
  versionRange: string;
};
