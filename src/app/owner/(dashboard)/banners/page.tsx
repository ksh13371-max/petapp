import { listAllBanners, listBusinessesWithStats } from "@/lib/queries";
import { AddBannerForm, BannerRowActions } from "@/components/OwnerBannerManage";
import { youtubeId } from "@/components/HomeBannerCarousel";

const TYPE_LABEL = { IMAGE: "이미지", VIDEO: "영상", YOUTUBE: "유튜브" } as const;

export default async function OwnerBannersPage() {
  const [banners, businesses] = await Promise.all([listAllBanners(), listBusinessesWithStats()]);
  const happyDog = businesses.find((b) => b.name === "해피독 미용실");

  return (
    <div className="max-w-4xl mx-auto px-4 py-5 md:px-8 md:py-8 flex flex-col gap-5">
      <div>
        <h1 className="text-[22px] font-extrabold">배너 광고 ({banners.length})</h1>
        <p className="text-sm text-ink-500 mt-1">고객 홈 화면 검색창 바로 아래에서 순서대로 넘어가며 보여요.</p>
      </div>

      <div className="rounded-2xl border border-ink-100 bg-white overflow-hidden">
        {banners.length === 0 && <p className="py-12 text-center text-ink-400 text-sm">등록된 배너가 없어요. 아래에서 추가해보세요.</p>}
        {banners.map((b, i) => {
          const yt = b.mediaType === "YOUTUBE" ? youtubeId(b.mediaUrl) : null;
          return (
            <div key={b.id} className="flex flex-col md:flex-row md:items-center gap-3 px-4 md:px-5 py-4 border-b border-ink-50 last:border-b-0">
              <div className="relative w-full md:w-[200px] aspect-[5/2] rounded-xl overflow-hidden bg-ink-100 shrink-0">
                {b.mediaType === "VIDEO" ? (
                  <video src={b.mediaUrl} muted playsInline preload="metadata" className="w-full h-full object-cover" />
                ) : (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={yt ? `https://img.youtube.com/vi/${yt}/hqdefault.jpg` : b.mediaUrl} alt="" className="w-full h-full object-cover" />
                )}
                <span className="absolute top-1.5 left-1.5 text-[10px] font-bold text-white bg-black/40 rounded px-1.5 py-0.5">
                  {TYPE_LABEL[b.mediaType] ?? b.mediaType}
                </span>
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-bold truncate">{b.title || <span className="text-ink-400">(문구 없음)</span>}</p>
                {b.subtitle && <p className="text-xs text-ink-500 truncate">{b.subtitle}</p>}
                <p className="text-xs text-ink-400 mt-1 truncate">연결 업체: {b.businessName ?? "없음"}</p>
              </div>
              <BannerRowActions id={b.id} active={b.active === 1} isFirst={i === 0} isLast={i === banners.length - 1} />
            </div>
          );
        })}
      </div>

      <AddBannerForm businesses={businesses.map((b) => ({ id: b.id, name: b.name }))} defaultBusinessId={happyDog?.id} />
    </div>
  );
}
