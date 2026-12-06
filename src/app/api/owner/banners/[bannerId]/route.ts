import { NextResponse } from "next/server";
import { getSuperAdminSession } from "@/lib/auth";
import { deleteBanner, moveBanner, setBannerActive, updateBanner } from "@/lib/queries";
import { parseBannerInput } from "@/lib/bannerInput";
import { deleteMediaIfUnused } from "@/lib/media";
import { db } from "@/lib/db";

async function currentMediaUrl(id: string): Promise<string | undefined> {
  const row = await db.prepare(`SELECT media_url FROM home_banners WHERE id = ?`).get(id);
  return row?.mediaUrl;
}

export async function PATCH(request: Request, ctx: RouteContext<"/api/owner/banners/[bannerId]">) {
  const session = await getSuperAdminSession();
  if (!session) return NextResponse.json({ error: "권한이 없습니다." }, { status: 403 });

  const { bannerId } = await ctx.params;
  const body = (await request.json()) as { active?: boolean; move?: "up" | "down"; mediaUrl?: string };
  if (typeof body.mediaUrl === "string") {
    const parsed = await parseBannerInput(body);
    if ("error" in parsed) return NextResponse.json({ error: parsed.error }, { status: 400 });
    const oldUrl = await currentMediaUrl(bannerId);
    await updateBanner(bannerId, parsed.data);
    if (oldUrl !== parsed.data.mediaUrl) await deleteMediaIfUnused(oldUrl);
  }
  if (typeof body.active === "boolean") await setBannerActive(bannerId, body.active);
  if (body.move === "up" || body.move === "down") await moveBanner(bannerId, body.move);
  return NextResponse.json({ ok: true });
}

export async function DELETE(_request: Request, ctx: RouteContext<"/api/owner/banners/[bannerId]">) {
  const session = await getSuperAdminSession();
  if (!session) return NextResponse.json({ error: "권한이 없습니다." }, { status: 403 });

  const { bannerId } = await ctx.params;
  const oldUrl = await currentMediaUrl(bannerId);
  await deleteBanner(bannerId);
  await deleteMediaIfUnused(oldUrl);
  return NextResponse.json({ ok: true });
}
