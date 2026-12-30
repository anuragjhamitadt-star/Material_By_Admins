export const toast = (text: string) =>
  window.dispatchEvent(new CustomEvent('toast', { detail: text }));
