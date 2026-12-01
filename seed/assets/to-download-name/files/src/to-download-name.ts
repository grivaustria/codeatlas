/** "Cloud Basics (2025)" + "certificate" + ".pdf" → "cloud-basics-2025-certificate.pdf". */
export function toDownloadName(title: string, suffix = 'file', extension = ''): string {
  const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  return `${slug || suffix}-${suffix}${extension}`;
}
