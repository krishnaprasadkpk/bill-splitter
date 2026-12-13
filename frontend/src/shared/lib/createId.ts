/**
 * A random unique ID. `crypto.randomUUID` only exists on secure pages (HTTPS or localhost), so
 * opening the dev server from a phone at http://192.168.x.x needs the `getRandomValues` fallback.
 */
export function createId(): string {
  if (typeof crypto.randomUUID === 'function') return crypto.randomUUID()
  const bytes = crypto.getRandomValues(new Uint8Array(16))
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('')
}
