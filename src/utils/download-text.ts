/** Saves a blob as a file in the browser; nothing is executed (D-24, D-37, D-46). */
export const downloadBlob = (fileName: string, blob: Blob) => {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  link.click();
  URL.revokeObjectURL(url);
};

/** Saves text as a file in the browser. */
export const downloadText = (
  fileName: string,
  content: string,
  type = 'text/plain;charset=utf-8'
) => {
  downloadBlob(fileName, new Blob([content], { type }));
};
