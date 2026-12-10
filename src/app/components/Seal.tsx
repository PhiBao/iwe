export function Seal({
  valid,
  length,
  brokenAt,
  compact = false,
}: {
  valid: boolean;
  length: number;
  brokenAt?: number | null;
  compact?: boolean;
}) {
  return (
    <div className={`seal ${valid ? 'seal--ok' : 'seal--bad'} ${compact ? 'seal--compact' : ''}`} role="status">
      <span className="seal-ring" aria-hidden="true" />
      <span className="seal-label mono">{valid ? 'Chain intact' : `Broken at ${brokenAt ?? 'head'}`}</span>
      <span className="seal-meta mono">{length} entries</span>
    </div>
  );
}
