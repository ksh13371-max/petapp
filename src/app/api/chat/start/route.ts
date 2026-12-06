import { NextResponse } from "next/server";
import { getCustomerSession } from "@/lib/auth";
import { getBusinessById, getOrCreateThread } from "@/lib/queries";

export async function POST(request: Request) {
  const session = await getCustomerSession();
  if (!session) return NextResponse.json({ error: "로그인이 필요합니다." }, { status: 401 });

  const { businessId } = ((await request.json().catch(() => ({}))) ?? {}) as { businessId?: string };
  if (!businessId || !(await getBusinessById(businessId))) {
    return NextResponse.json({ error: "업체를 찾을 수 없습니다." }, { status: 404 });
  }
  const thread = await getOrCreateThread(businessId, session.sub);
  return NextResponse.json({ thread });
}
