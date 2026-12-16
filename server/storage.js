import { USER_MODELS, USER_TYPES } from '../src/models/userModels.js';
import { createInitialTasks } from '../src/data/sampleTasks.js';

const memoryStore = new Map();
let neonSqlClient = null;
let neonTableReady = false;
let redisClient = null;

export function createDefaultState(userType = USER_TYPES.STRUCTURED_PLANNER) {
  return {
    activeUserType: userType,
    tasks: createInitialTasks(),
    settingsByModel: {
      [USER_TYPES.STRUCTURED_PLANNER]: { ...USER_MODELS[USER_TYPES.STRUCTURED_PLANNER].defaultConfig },
      [USER_TYPES.ADAPTIVE_EXPLORER]: { ...USER_MODELS[USER_TYPES.ADAPTIVE_EXPLORER].defaultConfig },
    },
    handledKeys: [],
    autonomyLog: [
      {
        id: 'init-1',
        timestamp: new Date().toISOString(),
        action: 'manual',
        detail: 'Initialized backend workspace — no AI changes applied automatically.',
        userType,
      },
    ],
  };
}

export function getStorageMode() {
  if (process.env.DATABASE_URL) return 'neon-postgres';
  if (
    (process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN) ||
    (process.env.KV_REST_API_URL && process.env.KV_REST_API_TOKEN)
  ) {
    return 'upstash-redis';
  }
  return 'memory';
}

async function getNeonClient() {
  if (!neonSqlClient) {
    const { neon } = await import('@neondatabase/serverless');
    neonSqlClient = neon(process.env.DATABASE_URL);
  }
  if (!neonTableReady) {
    await neonSqlClient`
      CREATE TABLE IF NOT EXISTS autonotask_workspaces (
        id TEXT PRIMARY KEY,
        state JSONB NOT NULL,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `;
    neonTableReady = true;
  }
  return neonSqlClient;
}

async function getRedisClient() {
  if (!redisClient) {
    const { Redis } = await import('@upstash/redis');
    const url = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
    const token = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;
    redisClient = new Redis({ url, token });
  }
  return redisClient;
}

export async function loadWorkspaceState(workspaceId = 'default') {
  const mode = getStorageMode();

  if (mode === 'neon-postgres') {
    const sql = await getNeonClient();
    const rows = await sql`
      SELECT state FROM autonotask_workspaces WHERE id = ${workspaceId} LIMIT 1
    `;
    if (rows.length > 0 && rows[0].state) {
      return rows[0].state;
    }
    const fresh = createDefaultState();
    await sql`
      INSERT INTO autonotask_workspaces (id, state)
      VALUES (${workspaceId}, ${JSON.stringify(fresh)}::jsonb)
      ON CONFLICT (id) DO NOTHING
    `;
    return fresh;
  }

  if (mode === 'upstash-redis') {
    const redis = await getRedisClient();
    const key = `autonotask:ws:${workspaceId}`;
    const existing = await redis.get(key);
    if (existing && Array.isArray(existing.tasks)) {
      return existing;
    }
    const fresh = createDefaultState();
    await redis.set(key, fresh);
    return fresh;
  }

  if (!memoryStore.has(workspaceId)) {
    memoryStore.set(workspaceId, createDefaultState());
  }
  return structuredClone(memoryStore.get(workspaceId));
}

export async function saveWorkspaceState(workspaceId = 'default', nextState) {
  const mode = getStorageMode();

  if (mode === 'neon-postgres') {
    const sql = await getNeonClient();
    await sql`
      INSERT INTO autonotask_workspaces (id, state, updated_at)
      VALUES (${workspaceId}, ${JSON.stringify(nextState)}::jsonb, NOW())
      ON CONFLICT (id) DO UPDATE SET state = EXCLUDED.state, updated_at = NOW()
    `;
    return nextState;
  }

  if (mode === 'upstash-redis') {
    const redis = await getRedisClient();
    await redis.set(`autonotask:ws:${workspaceId}`, nextState);
    return nextState;
  }

  memoryStore.set(workspaceId, structuredClone(nextState));
  return nextState;
}
