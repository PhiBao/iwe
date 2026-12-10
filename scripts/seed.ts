/**
 * Seeds the labeled demo circle through the running Worker.
 *
 *   SEED_TOKEN=... pnpm seed -- --url http://127.0.0.1:8787
 *
 * SEED_TOKEN must match the Worker's configured secret. It is never stored here.
 */
import { readFileSync } from 'node:fs';

const urlIndex = process.argv.indexOf('--url');
const url = urlIndex >= 0 ? process.argv[urlIndex + 1] : 'http://127.0.0.1:8787';
const token = process.env.SEED_TOKEN;
if (!token) {
  console.error('SEED_TOKEN is not set');
  process.exit(2);
}

const res = await fetch(`${url}/api/dev/seed`, { method: 'POST', headers: { 'x-seed-token': token } });
if (!res.ok) {
  console.error(`Seed failed (${res.status}): ${(await res.text()).slice(0, 300)}`);
  process.exit(1);
}
const data = (await res.json()) as {
  circleId: string;
  adminLink: string;
  invites: Array<{ name: string; link: string }>;
};
const demo = JSON.parse(readFileSync('fixtures/demo-circle.json', 'utf8')) as { name: string; demoChat: string };

console.log(`Demo circle: ${demo.name}`);
console.log(`  owner link:  ${data.adminLink}`);
for (const i of data.invites) console.log(`  ${i.name.padEnd(16)} ${i.link}`);
console.log('\nDemo chat to paste in the tray:\n' + demo.demoChat);
