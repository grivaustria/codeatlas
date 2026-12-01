import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { getSupplier, listSuppliers } from './suppliers.api';
import { supplierKeys } from './suppliers.keys';
import type { SupplierListParams } from './suppliers.types';

export function useSuppliers(params: SupplierListParams) {
  return useQuery({
    queryKey: supplierKeys.list(params),
    queryFn: ({ signal }) => listSuppliers(params, signal),
    placeholderData: keepPreviousData,
  });
}

export function useSupplier(uid: string | undefined) {
  return useQuery({
    queryKey: supplierKeys.detail(uid ?? ''),
    queryFn: ({ signal }) => getSupplier(uid!, signal),
    enabled: Boolean(uid),
  });
}
