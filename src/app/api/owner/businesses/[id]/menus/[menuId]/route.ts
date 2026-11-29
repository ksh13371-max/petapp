import { NextResponse } from "next/server";
import { getSuperAdminSession } from "@/lib/auth";
import { deleteServiceMenu } from "@/lib/queries";

export async function DELETE(_request: Request, ctx: RouteContext<"/api/owner/businesses/[id]/menus/[menuId]">) {
  const session = await getSuperAdminSession();
  if (!session) return NextResponse.json({ error: "권한이 없습니다." }, { status: 403 });

  const { menuId } = await ctx.params;
  await deleteServiceMenu(menuId);
  return NextResponse.json({ ok: true });
}
