import { NextResponse } from "next/server";
import { getSuperAdminSession } from "@/lib/auth";
import { deleteBusinessImage } from "@/lib/queries";

export async function DELETE(_request: Request, ctx: RouteContext<"/api/owner/businesses/[id]/images/[imageId]">) {
  const session = await getSuperAdminSession();
  if (!session) return NextResponse.json({ error: "권한이 없습니다." }, { status: 403 });

  const { imageId } = await ctx.params;
  await deleteBusinessImage(imageId);
  return NextResponse.json({ ok: true });
}
