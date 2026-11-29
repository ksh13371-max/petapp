import { NextResponse } from "next/server";
import { getSuperAdminSession } from "@/lib/auth";
import { deleteServiceOption } from "@/lib/queries";

export async function DELETE(_request: Request, ctx: RouteContext<"/api/owner/businesses/[id]/options/[optionId]">) {
  const session = await getSuperAdminSession();
  if (!session) return NextResponse.json({ error: "권한이 없습니다." }, { status: 403 });

  const { optionId } = await ctx.params;
  await deleteServiceOption(optionId);
  return NextResponse.json({ ok: true });
}
