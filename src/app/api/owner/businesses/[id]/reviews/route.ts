import { NextResponse } from "next/server";
import { getSuperAdminSession } from "@/lib/auth";
import { createReview } from "@/lib/queries";

export async function POST(request: Request, ctx: RouteContext<"/api/owner/businesses/[id]/reviews">) {
  const session = await getSuperAdminSession();
  if (!session) return NextResponse.json({ error: "권한이 없습니다." }, { status: 403 });

  const { id } = await ctx.params;
  const { authorName, rating, content } = (await request.json()) as { authorName: string; rating: number; content: string };
  if (!authorName?.trim() || !content?.trim() || !rating) {
    return NextResponse.json({ error: "작성자, 별점, 내용을 입력해주세요." }, { status: 400 });
  }

  const review = await createReview({
    businessId: id,
    authorName: authorName.trim(),
    rating: Math.min(5, Math.max(1, Number(rating))),
    content: content.trim(),
  });
  return NextResponse.json({ review });
}
