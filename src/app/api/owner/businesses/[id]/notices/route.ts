import { NextResponse } from "next/server";
import { getSuperAdminSession } from "@/lib/auth";
import { createNotice } from "@/lib/queries";

export async function POST(request: Request, ctx: RouteContext<"/api/owner/businesses/[id]/notices">) {
  const session = await getSuperAdminSession();
  if (!session) return NextResponse.json({ error: "권한이 없습니다." }, { status: 403 });

  const { id } = await ctx.params;
  const { title, body: content } = (await request.json()) as { title: string; body: string };
  if (!title?.trim() || !content?.trim()) {
    return NextResponse.json({ error: "제목과 내용을 입력해주세요." }, { status: 400 });
  }

  const notice = await createNotice({ businessId: id, title: title.trim(), body: content.trim() });
  return NextResponse.json({ notice });
}
