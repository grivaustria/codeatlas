export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 ** 2) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 ** 3) return `${(bytes / 1024 ** 2).toFixed(1)} MB`;
  return `${(bytes / 1024 ** 3).toFixed(1)} GB`;
}

/** "Report.Final.PDF" → ".pdf"; no extension → "". */
export function fileExtension(name: string): string {
  const dot = name.lastIndexOf('.');
  return dot <= 0 ? '' : name.slice(dot).toLowerCase();
}

export type FileRule = { extensions: string[]; maxBytes: number };

/** Null when the file passes, else a sentence for the user. A convenience: the server checks again. */
export function checkFile(file: { name: string; size: number }, rule: FileRule): string | null {
  if (!rule.extensions.includes(fileExtension(file.name))) return `Use one of: ${rule.extensions.join(', ')}.`;
  if (file.size > rule.maxBytes) return `The file is larger than ${formatFileSize(rule.maxBytes)}.`;
  if (file.size === 0) return 'The file is empty.';
  return null;
}

export function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error ?? new Error('Could not read the file.'));
    reader.readAsDataURL(blob);
  });
}

/** Base64 without the `data:…;base64,` prefix. */
export async function blobToBase64(blob: Blob): Promise<string> {
  const url = await blobToDataUrl(blob);
  return url.slice(url.indexOf(',') + 1);
}
