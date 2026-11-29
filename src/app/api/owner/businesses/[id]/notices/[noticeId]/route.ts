import { NextResponse } from "next/server";
import { getSuperAdminSession } from "@/lib/auth";
import { deleteNotice } from "@/lib/queries";

export async function DELETE(_request: Request, ctx: RouteContext<"/api/owner/businesses/[id]/notices/[noticeId]">) {
  const session = await getSuperAdminSession();
  if (!session) return NextResponse.json({ error: "권한이 없습니다." }, { status: 403 });

  const { noticeId } = await ctx.params;
  await deleteNotice(noticeId);
  return NextResponse.json({ ok: true });
}
