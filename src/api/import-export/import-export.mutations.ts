import { useMutation, useQueryClient } from '@tanstack/react-query';
import { downloadBlob } from '@/utils/download-text';
import { assetKeys } from '../assets/assets.keys';
import { tagKeys } from '../tags/tags.keys';
import { dashboardKeys } from '../dashboard/dashboard.keys';
import { searchKeys } from '../search/search.keys';
import { confirmImport, downloadExport, previewImport } from './import-export.api';
import type { ExportTarget, ImportChoice } from './import-export.types';

/** A preview writes nothing, so it invalidates nothing. */
export const usePreviewImport = () => {
  return useMutation({ mutationFn: (files: File[]) => previewImport(files) });
};

/** Imported assets appear in lists, the dashboard, search and tag counts. */
export const useConfirmImport = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ files, choices }: { files: File[]; choices: ImportChoice[] }) =>
      confirmImport(files, choices),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: assetKeys.all });
      queryClient.invalidateQueries({ queryKey: dashboardKeys.all });
      queryClient.invalidateQueries({ queryKey: searchKeys.all });
      queryClient.invalidateQueries({ queryKey: tagKeys.all });
    },
  });
};

/** Downloads an export and hands it to the browser as a file; reads only, so nothing to invalidate. */
export const useDownloadExport = () => {
  return useMutation({
    mutationFn: async (target: ExportTarget) => {
      const file = await downloadExport(target);
      downloadBlob(file.fileName, file.blob);
      return file.fileName;
    },
  });
};
