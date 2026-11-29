import Link from "next/link";
import { listBusinessesWithStats } from "@/lib/queries";
import { categoryLabel, parseCategories } from "@/lib/categories";
import { won } from "@/lib/format";
import { Avatar } from "@/components/Avatar";
import { BusinessOwnerActions } from "@/components/BusinessOwnerActions";

export default async function OwnerBusinessesPage() {
  const businesses = await listBusinessesWithStats();

  return (
    <div className="max-w-6xl mx-auto px-8 py-8">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-[22px] font-extrabold">업체 관리 ({businesses.length})</h1>
        <Link href="/owner/businesses/new" className="h-10 px-4 rounded-xl bg-ink-900 text-white text-sm font-bold flex items-center">
          + 새 업체 등록
        </Link>
      </div>

      <div className="rounded-2xl border border-ink-100 bg-white overflow-hidden">
        <div className="grid grid-cols-[1.8fr_1.2fr_1fr_1fr_1fr_1.2fr] gap-2 px-5 py-3 text-[12px] font-bold text-ink-400 border-b border-ink-100">
          <span>업체</span>
          <span>카테고리</span>
          <span>오늘 예약</span>
          <span>승인 대기</span>
          <span>상태</span>
          <span className="text-right">액션</span>
        </div>

        {businesses.length === 0 && <p className="py-16 text-center text-ink-400 text-sm">등록된 업체가 없어요.</p>}

        {businesses.map((b) => (
          <div
            key={b.id}
            className="grid grid-cols-[1.8fr_1.2fr_1fr_1fr_1fr_1.2fr] gap-2 px-5 py-4 items-center border-b border-ink-50 last:border-b-0"
          >
            <Link href={`/owner/businesses/${b.id}`} className="flex items-center gap-3 min-w-0 hover:underline">
              <Avatar color={b.heroColor} size={38} label={b.name} />
              <div className="min-w-0">
                <p className="font-bold truncate">{b.name}</p>
                <p className="text-xs text-ink-400 truncate">{b.email}</p>
              </div>
            </Link>
            <div className="text-sm text-ink-700 truncate">{parseCategories(b.categories).map(categoryLabel).join(", ")}</div>
            <div className="text-sm">{b.todayReservationCount}건</div>
            <div className="text-sm">{b.pendingApprovalCount}건</div>
            <div>
              <span
                className={`text-[11px] font-bold px-2 py-1 rounded-full ${
                  b.status === "ACTIVE" ? "bg-mint-500/10 text-mint-500" : "bg-ink-100 text-ink-500"
                }`}
              >
                {b.status === "ACTIVE" ? "활성" : "정지됨"}
              </span>
            </div>
            <div className="flex justify-end">
              <BusinessOwnerActions businessId={b.id} status={b.status} />
            </div>
          </div>
        ))}
      </div>

      <p className="text-xs text-ink-400 mt-3">오늘 전체 매출 합계: {won(businesses.reduce((sum, b) => sum + b.todayRevenue, 0))}</p>
    </div>
  );
}
