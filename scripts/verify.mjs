/**
 * Offline proof verifier - no dependencies, no database, no trust in Iwe.
 *
 *   node scripts/verify.mjs proof.json
 *
 * The proof file comes from /api/public/circles/:id/proof. It contains the
 * stored canonical payload of every event. We recompute each SHA-256 link from
 * genesis and compare with the published head.
 */
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';

const GENESIS = '0'.repeat(64);
const file = process.argv[2];
if (!file) {
  console.error('usage: node scripts/verify.mjs <proof.json>');
  process.exit(2);
}

const proof = JSON.parse(readFileSync(file, 'utf8'));
const events = proof.events ?? [];

let prev = GENESIS;
for (let i = 0; i < events.length; i++) {
  const e = events[i];
  const expectedSeq = i + 1;
  if (e.seq !== expectedSeq) {
    console.error(`BROKEN at seq ${e.seq}: expected seq ${expectedSeq}`);
    process.exit(1);
  }
  if (e.prevHash !== prev) {
    console.error(`BROKEN at seq ${e.seq}: previous hash mismatch`);
    process.exit(1);
  }
  const h = createHash('sha256').update(`${e.prevHash}\n${e.type}\n${e.payloadJson}`).digest('hex');
  if (h !== e.hash) {
    console.error(`BROKEN at seq ${e.seq}: hash mismatch`);
    process.exit(1);
  }
  prev = h;
}

if (prev !== proof.head) {
  console.error('BROKEN: head mismatch');
  process.exit(1);
}
console.log(`OK ${events.length} entries, head ${proof.head.slice(0, 12)}...`);
