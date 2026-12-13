const AVATAR_COLOURS = 10

/**
 * Picks a palette colour from the person's ID, not their position, so a person keeps the same
 * colour on every screen even after someone else is removed.
 */
export function avatarColour(id: string): string {
  let hash = 0
  for (const char of id) hash = (hash * 31 + char.charCodeAt(0)) >>> 0
  return `var(--avatar-${String((hash % AVATAR_COLOURS) + 1)})`
}

export function initials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean)
  const letters = words.length > 1 ? [words[0], words[words.length - 1]] : words
  return letters
    .map((word) => Array.from(word ?? '')[0] ?? '')
    .join('')
    .toUpperCase()
}
