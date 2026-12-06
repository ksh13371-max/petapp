import { Pool, type PoolClient } from "pg";

type Queryable = {
  query: (text: string, values?: unknown[]) => Promise<{ rows: Record<string, unknown>[]; rowCount: number | null }>;
};

declare global {
  var __petPool: Pool | undefined;
}

const connectionString = process.env.DATABASE_URL;
const isLocal = !!connectionString && /localhost|127\.0\.0\.1/.test(connectionString);

export const pool =
  global.__petPool ??
  new Pool({
    connectionString,
    ssl: isLocal ? undefined : { rejectUnauthorized: false },
    max: 5,
  });
if (process.env.NODE_ENV !== "production") global.__petPool = pool;

// ---- snake_case (DB) <-> camelCase (app) ----
function camelize(key: string) {
  return key.replace(/_([a-z0-9])/g, (_, c) => c.toUpperCase());
}
function camelizeRow<T>(row: Record<string, unknown>): T {
  const out: Record<string, unknown> = {};
  for (const k in row) out[camelize(k)] = row[k];
  return out as T;
}

// ---- parse `@camelName` / `?` placeholders into Postgres `$1, $2, ...` ----
function toPgQuery(sql: string) {
  const names: (string | null)[] = [];
  let i = 0;
  const text = sql.replace(/@(\w+)|\?/g, (_match, name?: string) => {
    i++;
    names.push(name ?? null);
    return `$${i}`;
  });
  return { text, names };
}

function resolveParams(names: (string | null)[], args: unknown[]): unknown[] {
  if (names.some((n) => n !== null)) {
    const obj = (args[0] ?? {}) as Record<string, unknown>;
    return names.map((n) => (n ? (obj[n] ?? null) : null));
  }
  return args;
}

function wrapStatement(queryable: Queryable, sql: string) {
  const { text, names } = toPgQuery(sql);
  return {
    run: async (...args: unknown[]) => {
      await ensureSchema();
      const values = resolveParams(names, args);
      const res = await queryable.query(text, values);
      return { changes: res.rowCount ?? 0 };
    },
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    get: async (...args: any[]): Promise<any> => {
      await ensureSchema();
      const values = resolveParams(names, args);
      const res = await queryable.query(text, values);
      return res.rows[0] ? camelizeRow(res.rows[0]) : undefined;
    },
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    all: async (...args: any[]): Promise<any[]> => {
      await ensureSchema();
      const values = resolveParams(names, args);
      const res = await queryable.query(text, values);
      return res.rows.map((r) => camelizeRow(r));
    },
  };
}

function makeDb(queryable: Queryable) {
  return {
    exec: async (sql: string) => {
      await queryable.query(sql);
    },
    prepare: (sql: string) => wrapStatement(queryable, sql),
  };
}

export const db = makeDb(pool);
export type Db = ReturnType<typeof makeDb>;

export async function withTransaction<T>(fn: (tx: Db) => Promise<T>): Promise<T> {
  await ensureSchema();
  const client: PoolClient = await pool.connect();
  try {
    await client.query("BEGIN");
    const result = await fn(makeDb(client));
    await client.query("COMMIT");
    return result;
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }
}

async function runInitSchema() {
  const bannerCheck = await pool.query(`SELECT to_regclass('public.home_banners') AS t`);
  const bannersExisted = bannerCheck.rows[0]?.t != null;

  await pool.query(`
    CREATE TABLE IF NOT EXISTS businesses (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      district TEXT NOT NULL DEFAULT '강남구 역삼동',
      address TEXT NOT NULL DEFAULT '',
      phone TEXT NOT NULL DEFAULT '',
      description TEXT NOT NULL DEFAULT '',
      hero_color TEXT NOT NULL DEFAULT '#f4d9c6',
      categories TEXT NOT NULL DEFAULT 'GROOMING',
      open_time TEXT NOT NULL DEFAULT '10:00',
      close_time TEXT NOT NULL DEFAULT '19:00',
      rating REAL NOT NULL DEFAULT 4.8,
      review_count INTEGER NOT NULL DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'ACTIVE',
      deposit_price INTEGER NOT NULL DEFAULT 20000,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS business_images (
      id TEXT PRIMARY KEY,
      business_id TEXT NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
      url TEXT NOT NULL,
      sort_order INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS reviews (
      id TEXT PRIMARY KEY,
      business_id TEXT NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
      author_name TEXT NOT NULL,
      rating INTEGER NOT NULL,
      content TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS platform_admins (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS staff (
      id TEXT PRIMARY KEY,
      business_id TEXT NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
      name TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS service_menus (
      id TEXT PRIMARY KEY,
      business_id TEXT NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
      name TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      price INTEGER NOT NULL,
      duration_min INTEGER NOT NULL DEFAULT 60,
      category TEXT NOT NULL DEFAULT 'GROOMING',
      sort_order INTEGER NOT NULL DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS service_options (
      id TEXT PRIMARY KEY,
      business_id TEXT NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
      name TEXT NOT NULL,
      price INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS customers (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      phone TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS pets (
      id TEXT PRIMARY KEY,
      customer_id TEXT NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
      name TEXT NOT NULL,
      breed TEXT NOT NULL,
      weight_kg REAL NOT NULL,
      age INTEGER NOT NULL,
      avatar_color TEXT NOT NULL DEFAULT '#f4d9c6',
      note TEXT NOT NULL DEFAULT ''
    );

    CREATE TABLE IF NOT EXISTS reservations (
      id TEXT PRIMARY KEY,
      business_id TEXT NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
      customer_id TEXT NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
      pet_id TEXT NOT NULL REFERENCES pets(id) ON DELETE CASCADE,
      service_menu_id TEXT NOT NULL REFERENCES service_menus(id),
      staff_name TEXT NOT NULL DEFAULT '담당자',
      scheduled_at TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'PENDING_APPROVAL',
      request_note TEXT NOT NULL DEFAULT '',
      total_price INTEGER NOT NULL,
      deposit_price INTEGER NOT NULL DEFAULT 20000,
      deposit_paid INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      completed_at TEXT
    );

    CREATE TABLE IF NOT EXISTS reservation_options (
      id TEXT PRIMARY KEY,
      reservation_id TEXT NOT NULL REFERENCES reservations(id) ON DELETE CASCADE,
      service_option_id TEXT NOT NULL REFERENCES service_options(id)
    );

    CREATE TABLE IF NOT EXISTS stays (
      id TEXT PRIMARY KEY,
      business_id TEXT NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
      pet_id TEXT NOT NULL REFERENCES pets(id) ON DELETE CASCADE,
      check_in TEXT NOT NULL,
      check_out TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'RESERVED'
    );

    CREATE TABLE IF NOT EXISTS notices (
      id TEXT PRIMARY KEY,
      business_id TEXT NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      body TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS chat_threads (
      id TEXT PRIMARY KEY,
      business_id TEXT NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
      customer_id TEXT NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
      reservation_id TEXT REFERENCES reservations(id),
      last_message_at TEXT NOT NULL,
      customer_unread INTEGER NOT NULL DEFAULT 0,
      business_unread INTEGER NOT NULL DEFAULT 0,
      UNIQUE(business_id, customer_id)
    );

    CREATE TABLE IF NOT EXISTS chat_messages (
      id TEXT PRIMARY KEY,
      thread_id TEXT NOT NULL REFERENCES chat_threads(id) ON DELETE CASCADE,
      sender_type TEXT NOT NULL,
      content TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS home_banners (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL DEFAULT '',
      subtitle TEXT NOT NULL DEFAULT '',
      media_type TEXT NOT NULL DEFAULT 'IMAGE',
      media_url TEXT NOT NULL,
      business_id TEXT REFERENCES businesses(id) ON DELETE SET NULL,
      sort_order INTEGER NOT NULL DEFAULT 0,
      active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS media_files (
      id TEXT PRIMARY KEY,
      content_type TEXT NOT NULL,
      size INTEGER NOT NULL,
      complete INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS media_chunks (
      file_id TEXT NOT NULL REFERENCES media_files(id) ON DELETE CASCADE,
      idx INTEGER NOT NULL,
      data BYTEA NOT NULL,
      PRIMARY KEY (file_id, idx)
    );

    CREATE INDEX IF NOT EXISTS idx_reservations_business ON reservations(business_id);
    CREATE INDEX IF NOT EXISTS idx_reservations_customer ON reservations(customer_id);
    CREATE INDEX IF NOT EXISTS idx_chat_messages_thread ON chat_messages(thread_id);

    ALTER TABLE businesses ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'ACTIVE';
    ALTER TABLE businesses ADD COLUMN IF NOT EXISTS deposit_price INTEGER NOT NULL DEFAULT 20000;
    ALTER TABLE reservations ADD COLUMN IF NOT EXISTS canceled_by TEXT;
  `);

  // 배너 테이블이 처음 만들어질 때만 해피독 미용실 샘플 배너를 넣는다 (이후 관리자가 지워도 다시 생기지 않음).
  if (!bannersExisted) await seedSampleBanners();
}

const SAMPLE_BANNER_IMG = (id: string) => `https://images.unsplash.com/${id}?w=1200&q=80&auto=format&fit=crop`;
const SAMPLE_BANNERS = [
  { id: "banner_sample_1", title: "우리 아이 첫 미용, 해피독에서", subtitle: "해피독 미용실 · 강남구 역삼동", img: "photo-1561037404-61cd46aa615b" },
  { id: "banner_sample_2", title: "보송보송 목욕 + 위생미용", subtitle: "해피독 미용실 지금 예약하기", img: "photo-1588943211346-0908a1fb0b01" },
  { id: "banner_sample_3", title: "스타일 컷도 해피독에 맡겨주세요", subtitle: "1:1 상담 후 맞춤 미용", img: "photo-1537151608828-ea2b11777ee8" },
];

async function seedSampleBanners() {
  const { rows } = await pool.query(`SELECT id FROM businesses WHERE name = '해피독 미용실' ORDER BY created_at ASC LIMIT 1`);
  const businessId = (rows[0]?.id as string | undefined) ?? null;
  const now = new Date().toISOString();
  for (const [i, b] of SAMPLE_BANNERS.entries()) {
    await pool.query(
      `INSERT INTO home_banners (id, title, subtitle, media_type, media_url, business_id, sort_order, active, created_at)
       VALUES ($1, $2, $3, 'IMAGE', $4, $5, $6, 1, $7) ON CONFLICT (id) DO NOTHING`,
      [b.id, b.title, b.subtitle, SAMPLE_BANNER_IMG(b.img), businessId, i, now]
    );
  }
}

declare global {
  var __petSchemaReady: Promise<void> | undefined;
}

export function ensureSchema(): Promise<void> {
  if (!global.__petSchemaReady) global.__petSchemaReady = runInitSchema();
  return global.__petSchemaReady;
}

export function newId(prefix: string) {
  return `${prefix}_${crypto.randomUUID().replace(/-/g, "").slice(0, 20)}`;
}
