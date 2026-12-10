import type { MiddlewareHandler } from 'hono';
import type { Env } from '../env';
import type { Session } from '@/shared/types';
import { AppError } from './errors';

export type AppEnv = { Bindings: Env; Variables: { session: Session } };

export const requireSession: MiddlewareHandler<AppEnv> = async (c, next) => {
  if (!c.get('session')) throw new AppError(401, 'unauthorized', 'Sign in with your link first');
  await next();
};

export const requireAdmin: MiddlewareHandler<AppEnv> = async (c, next) => {
  const s = c.get('session');
  if (!s || s.role !== 'admin') throw new AppError(403, 'forbidden', 'Only the book owner can do this');
  await next();
};

/** Requires a session that belongs to the circle in the route param. */
export const requireCircleMember: MiddlewareHandler<AppEnv> = async (c, next) => {
  const s = c.get('session');
  const circleId = c.req.param('id') ?? '';
  if (!s || s.circleId !== circleId) throw new AppError(403, 'forbidden', 'You are not a member of this book');
  await next();
};
