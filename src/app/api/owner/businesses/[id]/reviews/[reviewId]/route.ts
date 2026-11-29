import { NextResponse } from "next/server";
import { getSuperAdminSession } from "@/lib/auth";
import { deleteReview } from "@/lib/queries";

export async function DELETE(_request: Request, ctx: RouteContext<"/api/owner/businesses/[id]/reviews/[reviewId]">) {
  const session = await getSuperAdminSession();
  if (!session) return NextResponse.json({ error: "권한이 없습니다." }, { status: 403 });

  const { reviewId } = await ctx.params;
  await deleteReview(reviewId);
  return NextResponse.json({ ok: true });
}
