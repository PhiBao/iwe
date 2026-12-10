import { ulid } from '@/shared/ids';
import { todayISO } from '@/shared/dates';
import type { CreateCircleInput } from '@/shared/schemas';
import { GENESIS_HASH } from './chain';
import { newToken, tokenHash } from './tokens';

export interface CreatedCircle {
  circleId: string;
  adminToken: string;
  invites: Array<{ memberId: string; name: string; token: string }>;
}

export async function createCircle(db: D1Database, input: CreateCircleInput): Promise<CreatedCircle> {
  const circleId = ulid();
  const adminToken = newToken();
  const adminHash = await tokenHash(adminToken);
  const createdAt = new Date().toISOString();
  const drawSeed = input.rotationMode === 'draw' ? newToken().slice(0, 12) : null;
  const startDate = input.startDate ?? todayISO();

  const members = input.members.map((m, i) => ({
    id: ulid(),
    name: m.name,
    phone: m.phone ?? null,
    aliases: m.aliases ?? [],
    position: i + 1,
    token: newToken(),
  }));
  const hashes = await Promise.all(members.map((m) => tokenHash(m.token)));

  const statements = [
    db
      .prepare(
        `INSERT INTO circles (id, name, contribution_kobo, frequency, rotation_mode, draw_seed, start_date,
          admin_token_hash, chain_head, chain_length, is_demo, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 0, ?)`,
      )
      .bind(
        circleId,
        input.name,
        input.contributionKobo,
        input.frequency,
        input.rotationMode,
        drawSeed,
        startDate,
        adminHash,
        GENESIS_HASH,
        createdAt,
      ),
    ...members.map((m, i) =>
      db
        .prepare(
          `INSERT INTO members (id, circle_id, name, phone, aliases_json, payout_position, invite_token_hash, joined_at, created_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, NULL, ?)`,
        )
        .bind(m.id, circleId, m.name, m.phone, JSON.stringify(m.aliases), m.position, hashes[i], createdAt),
    ),
  ];
  await db.batch(statements);

  return {
    circleId,
    adminToken,
    invites: members.map((m) => ({ memberId: m.id, name: m.name, token: m.token })),
  };
}
