import { ulid } from '@/shared/ids';
import { sha256Hex } from './chain';
import { appendEvent } from './chain';
import { createCircle } from './circles';
import { getCircle, listMembers, listRounds } from '../db/queries';

export const DEMO_NAME = 'Ilorin Market Ajo (Demo)';
const DEMO_MEMBERS = ['Amina Bello', 'Tunde Adeyemi', 'Musa Ibrahim', 'Ngozi Okafor', 'Ibrahim Sule', 'Fatima Yusuf'];
const CONTRIBUTION = 2_000_000;
const DEMO_CHAT = `[01/09/2026, 09:10] Amina Bello: Good morning. September contribution na 20k, make una send to Amina this month.
[01/09/2026, 10:02] Tunde Adeyemi: Sent 20k, GTB
[01/09/2026, 10:05] Amina Bello: Received Tunde
[01/09/2026, 12:20] Ngozi Okafor: Mine is in. OPay ref OPY-1102-0901
[02/09/2026, 08:44] Musa Ibrahim: 20k sent
[03/09/2026, 19:12] Fatima Yusuf: Please small time, salary no land
[04/09/2026, 11:30] Ibrahim Sule: Done, 20k`;

export interface SeedResult {
  circleId: string;
  adminToken: string;
  invites: Array<{ name: string; link: string }>;
}

export async function seedDemo(db: D1Database): Promise<SeedResult> {
  const existing = await db.prepare('SELECT id FROM circles WHERE is_demo = 1').all<{ id: string }>();
  for (const row of existing.results) {
    await db.prepare('DELETE FROM rate_limits WHERE circle_id = ?').bind(row.id).run();
  }
  await db.prepare('DELETE FROM circles WHERE is_demo = 1').run();

  const created = await createCircle(db, {
    name: DEMO_NAME,
    contributionKobo: CONTRIBUTION,
    frequency: 'monthly',
    rotationMode: 'fixed',
    startDate: '2026-09-01',
    members: DEMO_MEMBERS.map((name) => ({ name })),
  });
  await db.prepare('UPDATE circles SET is_demo = 1 WHERE id = ?').bind(created.circleId).run();

  const circle = await getCircle(db, created.circleId);
  const members = (await listMembers(db, created.circleId)).results;
  const rounds = (await listRounds(db, created.circleId)).results;

  const evidenceSha = await sha256Hex(DEMO_CHAT);
  const evidenceId = ulid();
  await db
    .prepare(
      `INSERT INTO evidence (id, circle_id, kind, source, sha256, r2_key, text_content, mime, uploaded_by_member_id, created_at)
       VALUES (?, ?, 'text', 'chat', ?, NULL, ?, NULL, NULL, ?)`,
    )
    .bind(evidenceId, created.circleId, evidenceSha, DEMO_CHAT, new Date().toISOString())
    .run();

  for (let i = 0; i < 3; i++) {
    const round = rounds[i]!;
    const paidAt = `${round.due_date}T10:00:00.000Z`;
    const contributionIds: string[] = [];
    for (const member of members) {
      const ev = await appendEvent(db, created.circleId, 'contribution', {
        memberId: member.id,
        roundId: round.id,
        amountKobo: CONTRIBUTION,
        paidAt,
        evidenceSha256: evidenceSha,
        note: 'Demo data',
      });
      contributionIds.push(ev.id);
    }
    for (let m = 0; m < contributionIds.length; m++) {
      if (i === 2 && m === 5) {
        await appendEvent(db, created.circleId, 'dispute', {
          refEventId: contributionIds[m]!,
          memberId: round.beneficiary_member_id,
          note: 'Said she paid but I never saw it',
        });
        continue;
      }
      await appendEvent(db, created.circleId, 'confirm', {
        refEventId: contributionIds[m]!,
        memberId: round.beneficiary_member_id,
      });
    }
    await appendEvent(db, created.circleId, 'payout', {
      memberId: round.beneficiary_member_id,
      roundId: round.id,
      amountKobo: CONTRIBUTION * members.length,
      paidAt,
      note: 'Demo payout',
    });
  }

  // The current round is in progress: contributions pending the beneficiary's confirmation.
  const currentRound = rounds[3];
  if (currentRound) {
    for (const member of [members[1], members[2], members[4]]) {
      if (!member) continue;
      await appendEvent(db, created.circleId, 'contribution', {
        memberId: member.id,
        roundId: currentRound.id,
        amountKobo: CONTRIBUTION,
        paidAt: '2026-12-09T10:00:00.000Z',
        evidenceSha256: evidenceSha,
        note: 'Demo data',
      });
    }
  }

  // Round 3 story: a disputed payment was re-sent and confirmed.
  const round3 = rounds[2];
  const fatima = members[5];
  if (round3 && fatima) {
    const resent = await appendEvent(db, created.circleId, 'contribution', {
      memberId: fatima.id,
      roundId: round3.id,
      amountKobo: CONTRIBUTION,
      paidAt: '2026-11-04T12:00:00.000Z',
      evidenceSha256: evidenceSha,
      note: 'Re-sent after the dispute',
    });
    await appendEvent(db, created.circleId, 'confirm', {
      refEventId: resent.id,
      memberId: round3.beneficiary_member_id,
      note: 'Got it this time',
    });
  }

  const nextRound = rounds[3]!;
  const proposalRows = [
    { member: members[1]!, status: 'successful', amount: CONTRIBUTION, quote: '[10/12/2026] Tunde: I don send 20k for December' },
    { member: members[3]!, status: 'successful', amount: CONTRIBUTION, quote: '[10/12/2026] Ngozi: Sent 20k from GTB' },
    { member: members[2]!, status: 'failed', amount: CONTRIBUTION, quote: 'OPay transfer FAILED - Ref OPY-771204-0606 - N20,000' },
  ];
  for (const p of proposalRows) {
    await db
      .prepare(
        `INSERT INTO proposals (id, circle_id, evidence_id, raw_member_name, amount_kobo, paid_at, bank, reference,
          transfer_status, confidence, source_quote, matched_member_id, matched_round_id, match_kind, anomaly_json, status, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'proposed', ?)`,
      )
      .bind(
        ulid(),
        created.circleId,
        evidenceId,
        p.member.name,
        p.amount,
        '2026-12-10T09:00:00.000Z',
        'GTB',
        null,
        p.status,
        0.9,
        p.quote,
        p.member.id,
        nextRound.id,
        p.status === 'failed' ? 'exact' : 'exact',
        JSON.stringify(p.status === 'failed' ? ['failed_status'] : []),
        new Date().toISOString(),
      )
      .run();
  }

  return {
    circleId: created.circleId,
    adminToken: created.adminToken,
    invites: created.invites.map((i) => ({ name: i.name, link: i.token })),
  };
}
