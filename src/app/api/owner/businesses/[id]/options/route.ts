import { NextResponse } from "next/server";
import { getSuperAdminSession } from "@/lib/auth";
import { createServiceOption } from "@/lib/queries";

export async function POST(request: Request, ctx: RouteContext<"/api/owner/businesses/[id]/options">) {
  const session = await getSuperAdminSession();
  if (!session) return NextResponse.json({ error: "권한이 없습니다." }, { status: 403 });

  const { id } = await ctx.params;
  const { name, price } = (await request.json()) as { name: string; price: number };
  if (!name?.trim() || !price) {
    return NextResponse.json({ error: "옵션명과 가격을 입력해주세요." }, { status: 400 });
  }

  const option = await createServiceOption({ businessId: id, name: name.trim(), price: Number(price) });
  return NextResponse.json({ option });
}
