// pdfmake 0.3 ships no types for its browser build; only what the DataTable export uses.
declare module 'pdfmake/build/pdfmake' {
  const pdfMake: {
    addVirtualFileSystem: (vfs: Record<string, string>) => void;
    createPdf: (doc: unknown) => unknown;
  };
  export default pdfMake;
}

declare module 'pdfmake/build/vfs_fonts' {
  const vfs: Record<string, string>;
  export default vfs;
}
