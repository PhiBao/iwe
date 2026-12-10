import { describe, expect, it } from 'vitest';
import { formatNaira, formatNairaShort, parseNaira } from '@/shared/money';

describe('money', () => {
  it('parses naira strings to kobo', () => {
    expect(parseNaira('₦20,000')).toBe(2_000_000);
    expect(parseNaira('20,000')).toBe(2_000_000);
    expect(parseNaira('N1,234.50')).toBe(123_450);
    expect(parseNaira('0')).toBe(0);
  });

  it('rejects invalid input', () => {
    expect(parseNaira('abc')).toBeNull();
    expect(parseNaira('1.234')).toBeNull();
    expect(parseNaira('')).toBeNull();
    expect(parseNaira('-50')).toBeNull();
  });

  it('formats kobo as naira', () => {
    expect(formatNaira(2_000_000)).toBe('₦20,000.00');
    expect(formatNaira(123_456_789)).toBe('₦1,234,567.89');
    expect(formatNaira(5)).toBe('₦0.05');
    expect(formatNaira(-100)).toBe('-₦1.00');
  });

  it('formats short amounts', () => {
    expect(formatNairaShort(2_000_000)).toBe('₦20k');
    expect(formatNairaShort(250_000_000)).toBe('₦2.5m');
  });

  it('round-trips', () => {
    for (const kobo of [1, 99, 100, 123_456, 2_000_000]) {
      expect(parseNaira(formatNaira(kobo))).toBe(kobo);
    }
  });
});
