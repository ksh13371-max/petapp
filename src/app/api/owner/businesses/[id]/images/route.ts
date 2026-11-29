import { NextResponse } from "next/server";
import { getSuperAdminSession } from "@/lib/auth";
import { createBusinessImage, listImagesByBusiness } from "@/lib/queries";

export async function POST(request: Request, ctx: RouteContext<"/api/owner/businesses/[id]/images">) {
  const session = await getSuperAdminSession();
  if (!session) return NextResponse.json({ error: "권한이 없습니다." }, { status: 403 });

  const { id } = await ctx.params;
  const { url } = (await request.json()) as { url: string };
  if (!url?.trim() || !/^https?:\/\//.test(url.trim())) {
    return NextResponse.json({ error: "올바른 이미지 URL을 입력해주세요 (http/https로 시작)." }, { status: 400 });
  }

  const existing = await listImagesByBusiness(id);
  const image = await createBusinessImage({ businessId: id, url: url.trim(), sortOrder: existing.length });
  return NextResponse.json({ image });
}
