import { NextResponse } from "next/server";
import { getSuperAdminSession } from "@/lib/auth";
import { createServiceMenu } from "@/lib/queries";

export async function POST(request: Request, ctx: RouteContext<"/api/owner/businesses/[id]/menus">) {
  const session = await getSuperAdminSession();
  if (!session) return NextResponse.json({ error: "권한이 없습니다." }, { status: 403 });

  const { id } = await ctx.params;
  const body = (await request.json()) as {
    name: string;
    description?: string;
    price: number;
    durationMin?: number;
    category?: string;
    sortOrder?: number;
  };
  if (!body.name?.trim() || !body.price) {
    return NextResponse.json({ error: "메뉴명과 가격을 입력해주세요." }, { status: 400 });
  }

  const menu = await createServiceMenu({
    businessId: id,
    name: body.name.trim(),
    description: body.description ?? "",
    price: Number(body.price),
    durationMin: Number(body.durationMin) || 60,
    category: body.category ?? "GROOMING",
    sortOrder: Number(body.sortOrder) || 0,
  });
  return NextResponse.json({ menu });
}
