import { db, pool, ensureSchema, newId } from "./db";

/** 업로드 파일은 2MB 조각으로 나눠 데이터베이스에 저장한다 (Vercel 요청 크기 제한 4.5MB 때문). */
export const MEDIA_CHUNK_SIZE = 2 * 1024 * 1024;
export const MAX_IMAGE_BYTES = 10 * 1024 * 1024;
export const MAX_VIDEO_BYTES = 50 * 1024 * 1024;
export const MEDIA_URL_PREFIX = "/api/media/";

export type MediaFile = { id: string; contentType: string; size: number; complete: number; createdAt: string };

export function mediaIdFromUrl(url: string): string | null {
  return url.startsWith(MEDIA_URL_PREFIX) ? url.slice(MEDIA_URL_PREFIX.length).split(/[?#]/)[0] || null : null;
}

export async function createMediaFile(contentType: string, size: number): Promise<MediaFile> {
  const id = newId("media");
  await db
    .prepare(`INSERT INTO media_files (id, content_type, size, complete, created_at) VALUES (?, ?, ?, 0, ?)`)
    .run(id, contentType, size, new Date().toISOString());
  return db.prepare(`SELECT * FROM media_files WHERE id = ?`).get(id);
}

export async function getMediaFile(id: string): Promise<MediaFile | undefined> {
  return db.prepare(`SELECT * FROM media_files WHERE id = ?`).get(id);
}

export async function putMediaChunk(fileId: string, idx: number, data: Buffer): Promise<void> {
  await ensureSchema();
  await pool.query(
    `INSERT INTO media_chunks (file_id, idx, data) VALUES ($1, $2, $3)
     ON CONFLICT (file_id, idx) DO UPDATE SET data = EXCLUDED.data`,
    [fileId, idx, data]
  );
}

/** 모든 조각이 다 올라왔는지 확인하고 완료로 표시한다. */
export async function completeMediaFile(id: string): Promise<boolean> {
  await ensureSchema();
  const file = await getMediaFile(id);
  if (!file) return false;
  const { rows } = await pool.query(`SELECT COUNT(*)::int AS n, COALESCE(SUM(length(data)), 0)::bigint AS total FROM media_chunks WHERE file_id = $1`, [id]);
  const expected = Math.ceil(file.size / MEDIA_CHUNK_SIZE);
  if (rows[0].n !== expected || Number(rows[0].total) !== file.size) return false;
  await pool.query(`UPDATE media_files SET complete = 1 WHERE id = $1`, [id]);
  return true;
}

export async function readMediaChunk(fileId: string, idx: number): Promise<Buffer | null> {
  await ensureSchema();
  const { rows } = await pool.query(`SELECT data FROM media_chunks WHERE file_id = $1 AND idx = $2`, [fileId, idx]);
  return (rows[0]?.data as Buffer | undefined) ?? null;
}

/** 더 이상 어떤 광고에서도 쓰지 않는 업로드 파일을 지운다. */
export async function deleteMediaIfUnused(url: string | null | undefined): Promise<void> {
  const id = url ? mediaIdFromUrl(url) : null;
  if (!id) return;
  const used = await db.prepare(`SELECT 1 AS x FROM home_banners WHERE media_url = ? LIMIT 1`).get(`${MEDIA_URL_PREFIX}${id}`);
  if (!used) await db.prepare(`DELETE FROM media_files WHERE id = ?`).run(id);
}
