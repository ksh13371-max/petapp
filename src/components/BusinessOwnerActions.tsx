"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export function BusinessOwnerActions({ businessId, status }: { businessId: string; status: "ACTIVE" | "SUSPENDED" }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function toggleStatus() {
    const nextStatus = status === "ACTIVE" ? "SUSPENDED" : "ACTIVE";
    const confirmMessage =
      nextStatus === "SUSPENDED" ? "이 업체를 정지할까요? 로그인이 막히고 고객 앱에서 숨겨져요." : "이 업체를 다시 활성화할까요?";
    if (!window.confirm(confirmMessage)) return;
    setLoading(true);
    await fetch(`/api/owner/businesses/${businessId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: nextStatus }),
    });
    setLoading(false);
    router.refresh();
  }

  async function remove() {
    if (!window.confirm("이 업체를 완전히 삭제할까요? 예약/채팅 등 모든 관련 데이터가 함께 삭제되며 되돌릴 수 없어요.")) return;
    setLoading(true);
    await fetch(`/api/owner/businesses/${businessId}`, { method: "DELETE" });
    setLoading(false);
    router.refresh();
  }

  return (
    <div className="flex gap-1.5">
      <button
        onClick={toggleStatus}
        disabled={loading}
        className={`px-3 py-1.5 rounded-lg text-[12px] font-bold whitespace-nowrap transition disabled:opacity-50 ${
          status === "ACTIVE" ? "bg-amber-50 text-amber-600 hover:bg-amber-100" : "bg-mint-500/10 text-mint-500 hover:bg-mint-500/20"
        }`}
      >
        {status === "ACTIVE" ? "정지" : "활성화"}
      </button>
      <button
        onClick={remove}
        disabled={loading}
        className="px-3 py-1.5 rounded-lg text-[12px] font-bold whitespace-nowrap bg-ink-100 text-ink-500 hover:bg-ink-200 transition disabled:opacity-50"
      >
        삭제
      </button>
    </div>
  );
}
