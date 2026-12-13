/** The backend's `{ data, error, meta }` envelope. */
export type ApiError = { type: string; message: string };

export type ApiMeta = {
  timestamp: string;
  requestId: string;
  page?: number;
  pageSize?: number;
  totalCount?: number;
  totalPages?: number;
  sort?: string;
  filters?: Record<string, string>;
};

export type ApiEnvelope<T> = { data: T; error: ApiError; meta: ApiMeta };

/** Query parameters every paged list accepts. */
export type PagedParams = {
  page?: number;
  pageSize?: number;
  sort?: string;
  search?: string;
  isActive?: boolean;
};

export type Paged<T> = {
  items: T[];
  page: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
};
