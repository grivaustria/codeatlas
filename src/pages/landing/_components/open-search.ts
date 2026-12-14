/** Opens the app-wide command palette, which listens for Ctrl+K (same as the app header's search). */
export const openSearch = () => {
  window.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', ctrlKey: true }));
};
