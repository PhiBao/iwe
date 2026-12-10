import { Hono } from 'hono';
import { errorHandler } from './middleware/errors';
import { getSession } from './middleware/session';
import type { AppEnv } from './middleware/scope';
import { auth } from './routes/auth';
import { circles } from './routes/circles';
import { demo } from './routes/demo';
import { dev } from './routes/dev';
import { circleEvidence, evidence } from './routes/evidence';
import { events } from './routes/events';
import { extraction } from './routes/extract';
import { health } from './routes/health';
import { circleMembers, members, roundActions } from './routes/members';
import { proposals } from './routes/proposals';
import { publicRoutes } from './routes/public';

const app = new Hono<AppEnv>();

app.use('*', async (c, next) => {
  await next();
  c.header('x-content-type-options', 'nosniff');
  c.header('x-frame-options', 'DENY');
  c.header('referrer-policy', 'strict-origin-when-cross-origin');
  c.header('permissions-policy', 'camera=(), microphone=(), geolocation=()');
  c.header(
    'content-security-policy',
    "default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; script-src 'self'; font-src 'self' data:; connect-src 'self'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'",
  );
});

app.use('/api/*', async (c, next) => {
  const session = await getSession(c, c.env.SESSION_SECRET);
  if (session) c.set('session', session);
  await next();
});

app.route('/api/health', health);
app.route('/api/auth', auth);
app.route('/api/circles', circles);
app.route('/api/circles', circleEvidence);
app.route('/api/circles', extraction);
app.route('/api/evidence', evidence);
app.route('/api', proposals);
app.route('/api', events);
app.route('/api/public', publicRoutes);
app.route('/api/dev', dev);
app.route('/api/demo', demo);
app.route('/api/circles', circleMembers);
app.route('/api/members', members);
app.route('/api/rounds', roundActions);

app.notFound((c) => {
  const url = new URL(c.req.url);
  const wantsHtml = (c.req.header('accept') ?? '').includes('text/html');
  if (!url.pathname.startsWith('/api') && wantsHtml) {
    return c.env.ASSETS.fetch(new Request(new URL('/', c.req.url).toString(), c.req.raw));
  }
  return c.json({ error: { code: 'not_found', message: 'Route not found' } }, 404);
});
app.onError(errorHandler);

export default app;
