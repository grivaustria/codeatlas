export type PagedParams = { page?: number; pageSize?: number; sort?: string; search?: string; isActive?: boolean };

export type Supplier = { uid: string; name: string; email: string | null; isActive: boolean };

export type SupplierInput = { name: string; email?: string | null };

export type SupplierListParams = PagedParams;
