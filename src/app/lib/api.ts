export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public code?: string,
  ) {
    super(message);
  }
}

export async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(path, {
    ...init,
    credentials: 'same-origin',
    headers: {
      ...(init?.body ? { 'content-type': 'application/json' } : {}),
      ...init?.headers,
    },
  });
  const text = await res.text();
  const data = text ? JSON.parse(text) : null;
  if (!res.ok) throw new ApiError(res.status, data?.error?.message ?? 'Request failed', data?.error?.code);
  return data as T;
}

export interface CreateCircleResponse {
  circleId: string;
  adminLink: string;
  invites: Array<{ memberId: string; name: string; link: string }>;
}

export function createCircleRequest(body: {
  name: string;
  contributionKobo: number;
  frequency: 'weekly' | 'monthly';
  rotationMode: 'fixed' | 'draw';
  members: Array<{ name: string; phone?: string }>;
}) {
  return api<CreateCircleResponse>('/api/circles', { method: 'POST', body: JSON.stringify(body) });
}
