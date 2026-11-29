import { NextResponse } from "next/server";
import { getSuperAdminSession } from "@/lib/auth";
import { getBusinessById, updateBusinessStatus, deleteBusiness, type Business } from "@/lib/queries";

export async function PATCH(request: Request, ctx: RouteContext<"/api/owner/businesses/[id]">) {
  const session = await getSuperAdminSession();
  if (!session) return NextResponse.json({ error: "권한이 없습니다." }, { status: 403 });

  const { id } = await ctx.params;
  const business = await getBusinessById(id);
  if (!business) return NextResponse.json({ error: "업체를 찾을 수 없습니다." }, { status: 404 });

  const { status } = (await request.json()) as { status: Business["status"] };
  const updated = await updateBusinessStatus(id, status);
  return NextResponse.json({ business: updated });
}

export async function DELETE(_request: Request, ctx: RouteContext<"/api/owner/businesses/[id]">) {
  const session = await getSuperAdminSession();
  if (!session) return NextResponse.json({ error: "권한이 없습니다." }, { status: 403 });

  const { id } = await ctx.params;
  const business = await getBusinessById(id);
  if (!business) return NextResponse.json({ error: "업체를 찾을 수 없습니다." }, { status: 404 });

  await deleteBusiness(id);
  return NextResponse.json({ ok: true });
}
