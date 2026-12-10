import type { MemberSummary } from '../lib/api';

export function MemberCard({ member, contributions }: { member: MemberSummary; contributions: number }) {
  return (
    <article className="member-card">
      <span className="member-card-tab mono">#{member.payoutPosition}</span>
      <h3 className="member-card-name">{member.name}</h3>
      <p className="mono member-card-meta">
        {member.joinedAt ? 'joined' : 'invite not opened'} · {contributions} entries
      </p>
    </article>
  );
}
