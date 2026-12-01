/** "My Photo (1).JPG" → "my-photo-1-.jpg". Leading and trailing dashes are removed. */
export const sanitizeFilename = (filename: string): string =>
  filename
    .toLowerCase()
    .replace(/[^a-z0-9.-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
