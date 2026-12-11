import { ENDPOINTS } from '@/constants/endpoints';
import { apiDownload, apiRequest, type Download } from '../client';
import type {
  ExportTarget,
  ImportChoice,
  ImportPreview,
  ImportResult,
} from './import-export.types';

const uploadForm = (files: File[], choices?: ImportChoice[]): FormData => {
  const form = new FormData();
  files.forEach((file) => form.append('files', file, file.name));
  if (choices) form.append('choices', JSON.stringify({ items: choices }));
  return form;
};

/** Reads the upload on the server and reports what it would create; nothing is written (D-43). */
export const previewImport = async (files: File[]): Promise<ImportPreview> => {
  return (
    await apiRequest<ImportPreview>(ENDPOINTS.imports.preview, {
      method: 'POST',
      body: uploadForm(files),
      auth: true,
    })
  ).data;
};

/** Sends the same upload again with the owner's choices; all chosen assets are created or none. */
export const confirmImport = async (
  files: File[],
  choices: ImportChoice[]
): Promise<ImportResult> => {
  return (
    await apiRequest<ImportResult>(ENDPOINTS.imports.confirm, {
      method: 'POST',
      body: uploadForm(files, choices),
      auth: true,
    })
  ).data;
};

/** Downloads an export ZIP (D-46) or npm package (D-50); visitors reach Public versions only (server-side). */
export const downloadExport = (target: ExportTarget): Promise<Download> => {
  if (target.kind === 'version') {
    const suffix = target.part === 'docs' ? '-docs' : '';
    return apiDownload(
      ENDPOINTS.assets.export(target.assetUid, target.version),
      `${target.slug}-${target.version}${suffix}.zip`,
      { query: { part: target.part }, auth: true }
    );
  }
  if (target.kind === 'npm') {
    return apiDownload(
      ENDPOINTS.assets.npmPackage(target.assetUid, target.version),
      `codeatlas-${target.slug}-${target.version}.tgz`,
      { auth: true }
    );
  }
  if (target.kind === 'workspace') {
    return apiDownload(ENDPOINTS.workspaces.export(target.workspaceUid), `${target.name}.zip`, {
      auth: true,
    });
  }
  return apiDownload(ENDPOINTS.exports.assets, 'codeatlas-export.zip', {
    method: 'POST',
    body: { uids: target.assetUids },
    auth: true,
  });
};
