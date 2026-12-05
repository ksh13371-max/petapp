import { NextResponse } from "next/server";
import { getSuperAdminSession } from "@/lib/auth";
import { deleteServiceOption, updateServiceOption } from "@/lib/queries";

export async function DELETE(_request: Request, ctx: RouteContext<"/api/owner/businesses/[id]/options/[optionId]">) {
  const session = await getSuperAdminSession();
  if (!session) return NextResponse.json({ error: "권한이 없습니다." }, { status: 403 });

  const { optionId } = await ctx.params;
  await deleteServiceOption(optionId);
  return NextResponse.json({ ok: true });
}

export async function PATCH(request: Request, ctx: RouteContext<"/api/owner/businesses/[id]/options/[optionId]">) {
  const session = await getSuperAdminSession();
  if (!session) return NextResponse.json({ error: "권한이 없습니다." }, { status: 403 });

  const { id, optionId } = await ctx.params;
  const body = (await request.json()) as Record<string, unknown>;
  const name = String(body.name ?? "").trim();
  const price = Number(body.price);
  if (!name || Number.isNaN(price)) return NextResponse.json({ error: "옵션명과 금액을 입력해주세요." }, { status: 400 });
  const ok = await updateServiceOption(id, optionId, { name, price });
  if (!ok) return NextResponse.json({ error: "항목을 찾을 수 없습니다." }, { status: 404 });
  return NextResponse.json({ ok: true });
}
