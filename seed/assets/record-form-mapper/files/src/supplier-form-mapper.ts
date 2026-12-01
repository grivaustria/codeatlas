// One mapper pair per resource, next to its form. Shown for a neutral "supplier" resource.

export type SupplierRecord = {
  uid: string;
  name: string;
  email: string | null;
  creditLimit: number | null;
  isPreferred: boolean;
  categoryUid: string | null;
};

export type SupplierRequest = Omit<SupplierRecord, 'uid'>;

/** Form inputs only hold strings and booleans; empty means "no value". */
export type SupplierForm = {
  name: string;
  email: string;
  creditLimit: string;
  isPreferred: boolean;
  categoryUid: string;
};

export const emptySupplierForm: SupplierForm = { name: '', email: '', creditLimit: '', isPreferred: false, categoryUid: '' };

export function toSupplierForm(record: SupplierRecord | undefined): SupplierForm {
  if (!record) return emptySupplierForm;
  return {
    name: record.name,
    email: record.email ?? '',
    creditLimit: record.creditLimit === null ? '' : String(record.creditLimit),
    isPreferred: record.isPreferred,
    categoryUid: record.categoryUid ?? '',
  };
}

const blankToNull = (value: string) => (value.trim() === '' ? null : value.trim());

export function toSupplierRequest(form: SupplierForm): SupplierRequest {
  const limit = blankToNull(form.creditLimit);
  return {
    name: form.name.trim(),
    email: blankToNull(form.email),
    creditLimit: limit === null ? null : Number(limit),
    isPreferred: form.isPreferred,
    categoryUid: blankToNull(form.categoryUid),
  };
}
