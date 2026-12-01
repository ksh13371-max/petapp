import { NextResponse } from "next/server";
import { getSuperAdminSession } from "@/lib/auth";
import { deleteServiceMenu, updateServiceMenu } from "@/lib/queries";

export async function DELETE(_request: Request, ctx: RouteContext<"/api/owner/businesses/[id]/menus/[menuId]">) {
  const session = await getSuperAdminSession();
  if (!session) return NextResponse.json({ error: "권한이 없습니다." }, { status: 403 });

  const { menuId } = await ctx.params;
  await deleteServiceMenu(menuId);
  return NextResponse.json({ ok: true });
}

export async function PATCH(request: Request, ctx: RouteContext<"/api/owner/businesses/[id]/menus/[menuId]">) {
  const session = await getSuperAdminSession();
  if (!session) return NextResponse.json({ error: "권한이 없습니다." }, { status: 403 });

  const { id, menuId } = await ctx.params;
  const body = (await request.json()) as Record<string, unknown>;
  const name = String(body.name ?? "").trim();
  const price = Number(body.price);
  if (!name || !price) return NextResponse.json({ error: "메뉴명과 가격을 입력해주세요." }, { status: 400 });
  const ok = await updateServiceMenu(id, menuId, {
    name,
    description: String(body.description ?? ""),
    price,
    durationMin: Number(body.durationMin) || 60,
  });
  if (!ok) return NextResponse.json({ error: "항목을 찾을 수 없습니다." }, { status: 404 });
  return NextResponse.json({ ok: true });
}
