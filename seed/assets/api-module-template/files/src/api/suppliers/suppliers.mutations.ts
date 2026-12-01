import { useMutation, useQueryClient } from '@tanstack/react-query';
import { saveSupplier } from './suppliers.api';
import { supplierKeys } from './suppliers.keys';
import type { SupplierInput } from './suppliers.types';

/** Mutations invalidate their module's `keys.all`. Pages never call useMutation directly. */
export function useSaveSupplier() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ input, uid }: { input: SupplierInput; uid?: string }) => saveSupplier(input, uid),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: supplierKeys.all }),
  });
}
