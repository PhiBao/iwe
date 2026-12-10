import { Hono } from 'hono';
import { errorHandler } from './middleware/errors';
import { getSession } from './middleware/session';
import type { AppEnv } from './middleware/scope';
import { auth } from './routes/auth';
import { circles } from './routes/circles';
import { dev } from './routes/dev';
import { circleEvidence, evidence } from './routes/evidence';
import { events } from './routes/events';
import { extraction } from './routes/extract';
import { health } from './routes/health';
import { proposals } from './routes/proposals';
import { publicRoutes } from './routes/public';

const app = new Hono<AppEnv>();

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

app.notFound((c) => c.json({ error: { code: 'not_found', message: 'Route not found' } }, 404));
app.onError(errorHandler);

export default app;
