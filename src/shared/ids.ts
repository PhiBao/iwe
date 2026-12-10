const ENCODING = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';

/** Lexicographically sortable id: 48-bit timestamp + 80 random bits, Crockford base32. */
export function ulid(now = Date.now()): string {
  let time = '';
  let t = now;
  for (let i = 0; i < 10; i++) {
    time = ENCODING[t % 32]! + time;
    t = Math.floor(t / 32);
  }
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  let rand = '';
  for (let i = 0; i < 16; i++) rand += ENCODING[bytes[i]! % 32];
  return time + rand;
}
