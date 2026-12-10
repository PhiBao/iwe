export const LIMITS = {
  minMembers: 2,
  maxMembers: 20,
  maxUploadBytes: 8 * 1024 * 1024,
  extractionPerCirclePerDay: 20,
  visionPerCirclePerDay: 10,
  chunkChars: 6000,
  maxEvidenceText: 50_000,
  sessionDays: 30,
} as const;

export const ALLOWED_IMAGE_MIME = ['image/png', 'image/jpeg'] as const;

export const EVENT_LABELS: Record<string, string> = {
  contribution: 'Contribution',
  payout: 'Payout',
  adjustment: 'Adjustment',
  confirm: 'Confirmed',
  dispute: 'Disputed',
};
