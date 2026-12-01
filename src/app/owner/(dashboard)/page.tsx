import Link from "next/link";
import { getPlatformStats, listBusinessesWithStats } from "@/lib/queries";
import { won } from "@/lib/format";
import { StatCard } from "@/components/StatCard";
import { Avatar } from "@/components/Avatar";

export default async function OwnerDashboardPage() {
  const stats = await getPlatformStats();
  const businesses = await listBusinessesWithStats();
  const recent = businesses.slice(0, 5);

  return (
    <div className="max-w-6xl mx-auto px-4 py-5 md:px-8 md:py-8">
      <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between mb-6 md:mb-7">
        <div>
          <p className="text-sm font-bold text-ink-500 mb-1">플랫폼 전체</p>
          <h1 className="text-[22px] md:text-[26px] font-extrabold">해피독 운영 현황</h1>
        </div>
        <Link
          href="/owner/businesses"
          className="self-start md:self-auto h-10 px-4 rounded-xl border border-ink-100 text-sm font-bold text-ink-700 flex items-center hover:bg-ink-50"
        >
          업체 전체보기
        </Link>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4 mb-5">
        <StatCard label="등록 업체" value={stats.totalBusinesses} sub={`활성 ${stats.activeBusinesses} · 정지 ${stats.suspendedBusinesses}`} />
        <StatCard label="오늘 전체 예약" value={stats.todayReservationsTotal} />
        <StatCard label="전체 승인 대기" value={stats.pendingApprovalTotal} accent="amber" />
        <StatCard label="오늘 전체 매출" value={won(stats.todayRevenueTotal)} accent="brand" />
      </div>

      <div className="flex items-center justify-between mb-3">
        <h2 className="text-lg font-extrabold">최근 등록 업체</h2>
        <Link href="/owner/businesses" className="text-sm font-bold text-ink-400 hover:text-ink-600">
          전체보기 ›
        </Link>
      </div>

      <div className="rounded-2xl border border-ink-100 bg-white divide-y divide-ink-100 overflow-hidden">
        {recent.length === 0 && <p className="p-8 text-center text-ink-400 text-sm">등록된 업체가 없어요.</p>}
        {recent.map((b) => (
          <div key={b.id} className="flex items-center gap-3 md:gap-4 px-4 md:px-5 py-4">
            <Avatar color={b.heroColor} size={44} label={b.name} />
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <span className="font-bold truncate">{b.name}</span>
                <span
                  className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${
                    b.status === "ACTIVE" ? "bg-mint-500/10 text-mint-500" : "bg-ink-100 text-ink-400"
                  }`}
                >
                  {b.status === "ACTIVE" ? "활성" : "정지됨"}
                </span>
              </div>
              <p className="text-sm text-ink-500 truncate mt-0.5">
                {b.district} · {b.email}
              </p>
            </div>
            <div className="text-right shrink-0">
              <p className="text-sm font-bold">오늘 예약 {b.todayReservationCount}건</p>
              <p className="text-xs text-ink-400">승인 대기 {b.pendingApprovalCount}건</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
