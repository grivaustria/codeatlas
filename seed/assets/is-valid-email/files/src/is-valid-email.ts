/** Loose shape check for live feedback; the server stays the authority. */
export const isValidEmail = (value: string): boolean => /^\S+@\S+\.\S+$/.test(value.trim());
