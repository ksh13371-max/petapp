import { NextResponse } from "next/server";
import { getSuperAdminSession } from "@/lib/auth";
import { createBanner } from "@/lib/queries";
import { parseBannerInput } from "@/lib/bannerInput";

export async function POST(request: Request) {
  const session = await getSuperAdminSession();
  if (!session) return NextResponse.json({ error: "권한이 없습니다." }, { status: 403 });

  const parsed = await parseBannerInput(await request.json());
  if ("error" in parsed) return NextResponse.json({ error: parsed.error }, { status: 400 });
  const banner = await createBanner(parsed.data);
  return NextResponse.json({ banner });
}
