import type { Context } from 'hono';
import type { ContentfulStatusCode } from 'hono/utils/http-status';

export class AppError extends Error {
  constructor(
    public status: ContentfulStatusCode,
    public code: string,
    message: string,
  ) {
    super(message);
    this.name = 'AppError';
  }
}

export function errorHandler(err: Error, c: Context) {
  if (err instanceof AppError) {
    return c.json({ error: { code: err.code, message: err.message } }, err.status);
  }
  // Never log request bodies, evidence or secrets - only the error identity.
  console.error(`${err.name}: ${err.message}`);
  return c.json({ error: { code: 'internal', message: 'Something went wrong' } }, 500);
}
