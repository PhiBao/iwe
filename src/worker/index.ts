import { Hono } from 'hono';
import { health } from './routes/health';

export interface Env {
  ASSETS: Fetcher;
  DB: D1Database;
}

const app = new Hono<{ Bindings: Env }>();

app.route('/api/health', health);

app.notFound((c) => c.json({ error: { code: 'not_found', message: 'Route not found' } }, 404));

app.onError((err, c) => {
  console.error(err);
  return c.json({ error: { code: 'internal', message: 'Something went wrong' } }, 500);
});

export default app;
