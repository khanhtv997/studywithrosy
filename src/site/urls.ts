/* Pure helpers for the website: safe links and images, and comparing content. */

/** Only web, mail and phone links; anything else (javascript:, data:) becomes nothing. */
export function safeHref(url: string | undefined | null) {
  const value = (url ?? '').trim();
  if (!value) return '';
  if (/^(https?:|mailto:|tel:)/i.test(value) || value.startsWith('/') || value.startsWith('#')) return value;
  if (/^[\w.-]+\.[a-z]{2,}(\/|$)/i.test(value)) return `https://${value}`;
  return '';
}

/** Image sources: our uploads, or web images. */
export function safeSrc(url: string | undefined | null) {
  const value = (url ?? '').trim();
  return /^(https?:\/\/|\/api\/site\/assets\/)/i.test(value) ? value : '';
}

/** JSON with object keys sorted, to compare content regardless of key order (the database reorders them). */
export function stableJson(value: unknown): string {
  return JSON.stringify(value, (_key, inner) => inner && typeof inner === 'object' && !Array.isArray(inner)
    ? Object.fromEntries(Object.keys(inner).sort().map(key => [key, (inner as Record<string, unknown>)[key]])) : inner);
}
