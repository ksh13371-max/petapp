import { NextResponse } from "next/server";
import { getSuperAdminSession } from "@/lib/auth";
import { createStaff } from "@/lib/queries";

export async function POST(request: Request, ctx: RouteContext<"/api/owner/businesses/[id]/staff">) {
  const session = await getSuperAdminSession();
  if (!session) return NextResponse.json({ error: "권한이 없습니다." }, { status: 403 });

  const { id } = await ctx.params;
  const { name } = (await request.json()) as { name: string };
  if (!name?.trim()) return NextResponse.json({ error: "이름을 입력해주세요." }, { status: 400 });

  const staff = await createStaff({ businessId: id, name: name.trim() });
  return NextResponse.json({ staff });
}
