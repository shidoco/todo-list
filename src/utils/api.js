const apiBaseUrl = import.meta.env.PROD
  ? (import.meta.env.VITE_BASE_URL?.trim().replace(/\/+$/, '') || '')
  : '';

export function apiUrl(path) {
  return `${apiBaseUrl}${path}`;
}