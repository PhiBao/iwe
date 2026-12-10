/** Worker bindings and configuration. Values come from wrangler.jsonc / secrets. */
export interface Env {
  ASSETS: Fetcher;
  DB: D1Database;
  EVIDENCE: R2Bucket;
  SESSION_SECRET: string;
  APP_BASE_URL?: string;
}
