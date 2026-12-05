import { NextResponse } from "next/server";
import { getSuperAdminSession } from "@/lib/auth";
import { deleteStaff, updateStaff } from "@/lib/queries";

export async function DELETE(_request: Request, ctx: RouteContext<"/api/owner/businesses/[id]/staff/[staffId]">) {
  const session = await getSuperAdminSession();
  if (!session) return NextResponse.json({ error: "권한이 없습니다." }, { status: 403 });

  const { staffId } = await ctx.params;
  await deleteStaff(staffId);
  return NextResponse.json({ ok: true });
}

export async function PATCH(request: Request, ctx: RouteContext<"/api/owner/businesses/[id]/staff/[staffId]">) {
  const session = await getSuperAdminSession();
  if (!session) return NextResponse.json({ error: "권한이 없습니다." }, { status: 403 });

  const { id, staffId } = await ctx.params;
  const body = (await request.json()) as Record<string, unknown>;
  const name = String(body.name ?? "").trim();
  if (!name) return NextResponse.json({ error: "이름을 입력해주세요." }, { status: 400 });
  const ok = await updateStaff(id, staffId, { name });
  if (!ok) return NextResponse.json({ error: "항목을 찾을 수 없습니다." }, { status: 404 });
  return NextResponse.json({ ok: true });
}
