import { apiPaged, apiRequest } from '../client';
import type { Supplier, SupplierInput, SupplierListParams } from './suppliers.types';

// Paths come from one constants file in a real app (no hard-coded '/api/' in modules).
const PATHS = { list: '/api/suppliers', item: (uid: string) => `/api/suppliers/${uid}` };

export const listSuppliers = (params: SupplierListParams, signal?: AbortSignal) =>
  apiPaged<Supplier>(PATHS.list, { query: params, auth: true, signal });

export const getSupplier = async (uid: string, signal?: AbortSignal) =>
  (await apiRequest<Supplier>(PATHS.item(uid), { auth: true, signal })).data;

export const saveSupplier = async (input: SupplierInput, uid?: string) =>
  (await apiRequest<Supplier>(uid ? PATHS.item(uid) : PATHS.list, { method: uid ? 'PUT' : 'POST', body: input, auth: true })).data;
