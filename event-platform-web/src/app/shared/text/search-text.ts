// Search that ignores case and diacritics, so "petrovic" finds "Petrović" (plan 9.2).
// Serbian "đ" is a separate letter, not a "d" with a mark, so it is mapped explicitly; "dj" is
// folded the same way, so both "djordjevic" and "dordevic" find "Đorđević".
export function normalizeSearchText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .replaceAll('đ', 'd')
    .replaceAll('dj', 'd')
    .trim();
}

// True when every word of the query appears in one of the texts.
export function matchesSearch(query: string, ...texts: readonly string[]): boolean {
  const words = normalizeSearchText(query).split(/\s+/).filter(Boolean);
  if (words.length === 0) {
    return true;
  }

  const haystack = texts.map(normalizeSearchText).join(' ');
  return words.every((word) => haystack.includes(word));
}
