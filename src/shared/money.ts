/** Money is always integer kobo (1 naira = 100 kobo). */

export function parseNaira(input: string): number | null {
  const cleaned = input
    .replace(/[₦,\s]/g, '')
    .replace(/^N/i, '')
    .trim();
  if (!/^\d+(\.\d{0,2})?$/.test(cleaned)) return null;
  const [naira = '0', koboPart = ''] = cleaned.split('.');
  const kobo = (koboPart + '00').slice(0, 2);
  const value = Number(naira) * 100 + Number(kobo);
  return Number.isSafeInteger(value) ? value : null;
}

export function formatNaira(kobo: number): string {
  const sign = kobo < 0 ? '-' : '';
  const abs = Math.abs(Math.trunc(kobo));
  const naira = Math.floor(abs / 100);
  const rest = abs % 100;
  const grouped = naira.toLocaleString('en-NG', { maximumFractionDigits: 0 });
  return `${sign}₦${grouped}.${String(rest).padStart(2, '0')}`;
}

export function formatNairaShort(kobo: number): string {
  const naira = Math.round(kobo / 100);
  if (naira >= 1_000_000) return `₦${(naira / 1_000_000).toFixed(naira % 1_000_000 === 0 ? 0 : 1)}m`;
  if (naira >= 1_000) return `₦${(naira / 1_000).toFixed(naira % 1_000 === 0 ? 0 : 1)}k`;
  return `₦${naira}`;
}
