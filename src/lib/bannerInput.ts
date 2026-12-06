import { getBusinessById, type BannerMediaType } from "./queries";
import { guessBannerType } from "./banners";
import { getMediaFile, mediaIdFromUrl } from "./media";

export type BannerInput = { title: string; subtitle: string; mediaType: BannerMediaType; mediaUrl: string; businessId: string | null };

/** 관리자 화면에서 보낸 배너 입력값을 검사·정리한다. 잘못되면 { error } 를 돌려준다. */
export async function parseBannerInput(body: {
  title?: string;
  subtitle?: string;
  mediaType?: string;
  mediaUrl?: string;
  businessId?: string | null;
}): Promise<{ data: BannerInput } | { error: string }> {
  const mediaUrl = body.mediaUrl?.trim() ?? "";
  const uploadedId = mediaIdFromUrl(mediaUrl);
  let mediaType: BannerMediaType;
  if (uploadedId) {
    // 직접 올린 파일: 파일 종류로 이미지/영상을 정한다.
    const file = await getMediaFile(uploadedId);
    if (!file?.complete) return { error: "올린 파일을 찾을 수 없어요. 다시 올려주세요." };
    mediaType = file.contentType.startsWith("video/") ? "VIDEO" : "IMAGE";
  } else {
    if (!/^https?:\/\//.test(mediaUrl)) return { error: "파일을 올리거나, 이미지·영상 주소(URL)를 http/https로 시작하게 입력해주세요." };
    mediaType =
      body.mediaType === "IMAGE" || body.mediaType === "VIDEO" || body.mediaType === "YOUTUBE" ? body.mediaType : guessBannerType(mediaUrl);
  }
  let businessId: string | null = body.businessId?.trim() || null;
  if (businessId && !(await getBusinessById(businessId))) businessId = null;
  return {
    data: {
      title: (body.title ?? "").trim().slice(0, 60),
      subtitle: (body.subtitle ?? "").trim().slice(0, 80),
      mediaType,
      mediaUrl,
      businessId,
    },
  };
}
