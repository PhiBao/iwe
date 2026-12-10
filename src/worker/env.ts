/** Worker bindings and configuration. Values come from wrangler.jsonc / secrets. */
export interface Env {
  ASSETS: Fetcher;
  DB: D1Database;
  EVIDENCE: R2Bucket;
  SESSION_SECRET: string;
  SANDBASE_API_KEY?: string;
  LLM_BASE_URL?: string;
  LLM_TEXT_MODEL?: string;
  LLM_VISION_MODEL?: string;
  APP_BASE_URL?: string;
  SEED_TOKEN?: string;
}
