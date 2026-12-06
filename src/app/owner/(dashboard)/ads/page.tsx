import { listAllBanners, listBusinessesWithStats } from "@/lib/queries";
import { AddBannerForm, BannerListItem } from "@/components/OwnerBannerManage";

export default async function OwnerAdsPage() {
  const [banners, businesses] = await Promise.all([listAllBanners(), listBusinessesWithStats()]);
  const businessOptions = businesses.map((b) => ({ id: b.id, name: b.name }));
  const happyDog = businesses.find((b) => b.name === "해피독 미용실");

  return (
    <div className="max-w-4xl mx-auto px-4 py-5 md:px-8 md:py-8 flex flex-col gap-5">
      <div>
        <h1 className="text-[22px] font-extrabold">앱 광고 ({banners.length})</h1>
        <p className="text-sm text-ink-500 mt-1">고객 홈 화면 검색창 바로 아래에서 순서대로 넘어가며 보여요. 각 광고의 [수정]을 누르면 사진·문구·연결 업체를 바꿀 수 있어요.</p>
      </div>

      <div className="rounded-2xl border border-ink-100 bg-white overflow-hidden">
        {banners.length === 0 && <p className="py-12 text-center text-ink-400 text-sm">등록된 광고가 없어요. 아래에서 추가해보세요.</p>}
        {banners.map((b, i) => (
          <BannerListItem
            key={b.id}
            banner={{
              id: b.id,
              title: b.title,
              subtitle: b.subtitle,
              mediaType: b.mediaType,
              mediaUrl: b.mediaUrl,
              businessId: b.businessId,
              businessName: b.businessName,
              active: b.active === 1,
            }}
            businesses={businessOptions}
            isFirst={i === 0}
            isLast={i === banners.length - 1}
          />
        ))}
      </div>

      <AddBannerForm businesses={businessOptions} defaultBusinessId={happyDog?.id} />
    </div>
  );
}
