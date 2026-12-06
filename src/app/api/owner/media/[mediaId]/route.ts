import { NextResponse } from "next/server";
import { getSuperAdminSession } from "@/lib/auth";
import { completeMediaFile, getMediaFile, MEDIA_CHUNK_SIZE, putMediaChunk } from "@/lib/media";

/** 조각 하나 올리기: PUT ?idx=0 (본문 = 파일 조각 바이트) */
export async function PUT(request: Request, ctx: RouteContext<"/api/owner/media/[mediaId]">) {
  const session = await getSuperAdminSession();
  if (!session) return NextResponse.json({ error: "권한이 없습니다." }, { status: 403 });

  const { mediaId } = await ctx.params;
  const idx = Number(new URL(request.url).searchParams.get("idx"));
  const file = await getMediaFile(mediaId);
  if (!file || file.complete) return NextResponse.json({ error: "업로드할 수 없는 파일이에요." }, { status: 400 });
  const total = Math.ceil(file.size / MEDIA_CHUNK_SIZE);
  if (!Number.isInteger(idx) || idx < 0 || idx >= total) return NextResponse.json({ error: "잘못된 조각 번호예요." }, { status: 400 });

  const data = Buffer.from(await request.arrayBuffer());
  const expected = idx === total - 1 ? file.size - idx * MEDIA_CHUNK_SIZE : MEDIA_CHUNK_SIZE;
  if (data.length !== expected) return NextResponse.json({ error: "조각 크기가 맞지 않아요." }, { status: 400 });

  await putMediaChunk(mediaId, idx, data);
  return NextResponse.json({ ok: true });
}

/** 업로드 끝: 모든 조각이 왔는지 확인 */
export async function POST(_request: Request, ctx: RouteContext<"/api/owner/media/[mediaId]">) {
  const session = await getSuperAdminSession();
  if (!session) return NextResponse.json({ error: "권한이 없습니다." }, { status: 403 });

  const { mediaId } = await ctx.params;
  const ok = await completeMediaFile(mediaId);
  if (!ok) return NextResponse.json({ error: "파일이 끝까지 올라가지 않았어요. 다시 시도해주세요." }, { status: 400 });
  return NextResponse.json({ ok: true, url: `/api/media/${mediaId}` });
}
