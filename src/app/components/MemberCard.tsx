import type { MemberSummary } from '../lib/api';

export function MemberCard({
  member,
  contributions,
  onNewLink,
  busy,
}: {
  member: MemberSummary;
  contributions: number;
  onNewLink?: () => void;
  busy?: boolean;
}) {
  return (
    <article className="member-card">
      <span className="member-card-tab mono">#{member.payoutPosition}</span>
      <h3 className="member-card-name">{member.name}</h3>
      <p className="mono member-card-meta">
        {member.joinedAt ? 'joined' : 'invite not opened'} · {contributions} entries
      </p>
      {onNewLink && (
        <button className="text-link member-card-action" onClick={onNewLink} disabled={busy}>
          New invite link
        </button>
      )}
    </article>
  );
}
