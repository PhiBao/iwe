const TITLES = new Set([
  'mr', 'mrs', 'miss', 'ms', 'mama', 'papa', 'alhaji', 'hajiya', 'uncle', 'aunty',
  'chief', 'engr', 'dr', 'baba', 'iya', 'mallam', 'madam',
]);

export function normalizeName(name: string): string {
  return name
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((t) => t && !TITLES.has(t))
    .join(' ')
    .trim();
}

export function levenshtein(a: string, b: string): number {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      cur[j] = Math.min(cur[j - 1]! + 1, prev[j]! + 1, prev[j - 1]! + cost);
    }
    prev = cur;
  }
  return prev[b.length]!;
}

/** 0..1 similarity between two names, tolerant of titles, order and typos. */
export function nameSimilarity(aRaw: string, bRaw: string): number {
  const a = normalizeName(aRaw);
  const b = normalizeName(bRaw);
  if (!a || !b) return 0;
  if (a === b) return 1;
  const full = 1 - levenshtein(a, b) / Math.max(a.length, b.length);
  const at = a.split(' ');
  const bt = b.split(' ');
  let tokenBest = 0;
  for (const x of at) {
    for (const y of bt) {
      if (x.length < 2 || y.length < 2) continue;
      const s = 1 - levenshtein(x, y) / Math.max(x.length, y.length);
      if (s > tokenBest) tokenBest = s;
    }
  }
  const overlap = at.filter((x) => bt.includes(x)).length;
  return Math.max(full, tokenBest * 0.9 + Math.min(overlap, 2) * 0.05);
}
