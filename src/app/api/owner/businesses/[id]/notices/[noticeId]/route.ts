import { NextResponse } from "next/server";
import { getSuperAdminSession } from "@/lib/auth";
import { deleteNotice, updateNotice } from "@/lib/queries";

export async function DELETE(_request: Request, ctx: RouteContext<"/api/owner/businesses/[id]/notices/[noticeId]">) {
  const session = await getSuperAdminSession();
  if (!session) return NextResponse.json({ error: "권한이 없습니다." }, { status: 403 });

  const { noticeId } = await ctx.params;
  await deleteNotice(noticeId);
  return NextResponse.json({ ok: true });
}

export async function PATCH(request: Request, ctx: RouteContext<"/api/owner/businesses/[id]/notices/[noticeId]">) {
  const session = await getSuperAdminSession();
  if (!session) return NextResponse.json({ error: "권한이 없습니다." }, { status: 403 });

  const { id, noticeId } = await ctx.params;
  const body = (await request.json()) as Record<string, unknown>;
  const title = String(body.title ?? "").trim();
  const text = String(body.body ?? "").trim();
  if (!title || !text) return NextResponse.json({ error: "제목과 내용을 입력해주세요." }, { status: 400 });
  const ok = await updateNotice(id, noticeId, { title, body: text });
  if (!ok) return NextResponse.json({ error: "항목을 찾을 수 없습니다." }, { status: 404 });
  return NextResponse.json({ ok: true });
}
