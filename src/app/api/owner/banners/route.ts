import { NextResponse } from "next/server";
import { getSuperAdminSession } from "@/lib/auth";
import { createBanner, getBusinessById, type BannerMediaType } from "@/lib/queries";

function guessType(url: string): BannerMediaType {
  if (/youtube\.com|youtu\.be/.test(url)) return "YOUTUBE";
  if (/\.(mp4|webm|mov|m4v)(\?|#|$)/i.test(url)) return "VIDEO";
  return "IMAGE";
}

export async function POST(request: Request) {
  const session = await getSuperAdminSession();
  if (!session) return NextResponse.json({ error: "권한이 없습니다." }, { status: 403 });

  const body = (await request.json()) as {
    title?: string;
    subtitle?: string;
    mediaType?: string;
    mediaUrl?: string;
    businessId?: string;
  };
  const mediaUrl = body.mediaUrl?.trim() ?? "";
  if (!/^https?:\/\//.test(mediaUrl)) {
    return NextResponse.json({ error: "이미지·영상 주소(URL)를 http/https로 시작하게 입력해주세요." }, { status: 400 });
  }
  const mediaType: BannerMediaType =
    body.mediaType === "IMAGE" || body.mediaType === "VIDEO" || body.mediaType === "YOUTUBE" ? body.mediaType : guessType(mediaUrl);

  let businessId: string | null = body.businessId?.trim() || null;
  if (businessId && !(await getBusinessById(businessId))) businessId = null;

  const banner = await createBanner({
    title: (body.title ?? "").trim().slice(0, 60),
    subtitle: (body.subtitle ?? "").trim().slice(0, 80),
    mediaType,
    mediaUrl,
    businessId,
  });
  return NextResponse.json({ banner });
}
