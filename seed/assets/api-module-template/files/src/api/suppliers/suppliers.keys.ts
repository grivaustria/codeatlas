import type { SupplierListParams } from './suppliers.types';

export const supplierKeys = {
  all: ['suppliers'] as const,
  list: (params: SupplierListParams) => [...supplierKeys.all, 'list', params] as const,
  detail: (uid: string) => [...supplierKeys.all, 'detail', uid] as const,
};
