"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { HomeBannerCarousel, type BannerSlide } from "@/components/HomeBannerCarousel";

const inputClass = "h-10 rounded-xl border border-ink-100 px-3 text-[14px] outline-none focus:border-ink-400 bg-ink-50 w-full";

async function send(url: string, method: "POST" | "PATCH" | "DELETE", body?: unknown) {
  const res = await fetch(url, {
    method,
    headers: body ? { "Content-Type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  }).catch(() => null);
  if (!res) return "네트워크 오류가 발생했습니다. 다시 시도해주세요.";
  if (!res.ok) return ((await res.json().catch(() => ({}))) as { error?: string }).error ?? "요청에 실패했습니다.";
  return "";
}

export function AddBannerForm({ businesses, defaultBusinessId }: { businesses: { id: string; name: string }[]; defaultBusinessId?: string }) {
  const router = useRouter();
  const [mediaUrl, setMediaUrl] = useState("");
  const [mediaType, setMediaType] = useState("AUTO");
  const [title, setTitle] = useState("");
  const [subtitle, setSubtitle] = useState("");
  const [businessId, setBusinessId] = useState(defaultBusinessId ?? "");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const previewType: BannerSlide["mediaType"] =
    mediaType !== "AUTO"
      ? (mediaType as BannerSlide["mediaType"])
      : /youtube\.com|youtu\.be/.test(mediaUrl)
        ? "YOUTUBE"
        : /\.(mp4|webm|mov|m4v)(\?|#|$)/i.test(mediaUrl)
          ? "VIDEO"
          : "IMAGE";

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    const err = await send("/api/owner/banners", "POST", {
      mediaUrl,
      mediaType: mediaType === "AUTO" ? undefined : mediaType,
      title,
      subtitle,
      businessId,
    });
    setLoading(false);
    setError(err);
    if (!err) {
      setMediaUrl("");
      setTitle("");
      setSubtitle("");
      router.refresh();
    }
  }

  return (
    <form onSubmit={submit} className="rounded-2xl border border-ink-100 bg-white p-4 md:p-5 flex flex-col gap-3">
      <h2 className="font-extrabold text-[15px]">새 배너 추가</h2>
      <label className="flex flex-col gap-1">
        <span className="text-[12px] font-bold text-ink-500">이미지 또는 영상 주소 (URL)</span>
        <input className={inputClass} value={mediaUrl} onChange={(e) => setMediaUrl(e.target.value)} placeholder="https://... (.jpg, .png, .mp4 또는 유튜브 링크)" />
      </label>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <label className="flex flex-col gap-1">
          <span className="text-[12px] font-bold text-ink-500">종류</span>
          <select className={inputClass} value={mediaType} onChange={(e) => setMediaType(e.target.value)}>
            <option value="AUTO">자동 인식</option>
            <option value="IMAGE">이미지</option>
            <option value="VIDEO">영상 파일 (mp4 등)</option>
            <option value="YOUTUBE">유튜브</option>
          </select>
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-[12px] font-bold text-ink-500">누르면 이동할 업체</span>
          <select className={inputClass} value={businessId} onChange={(e) => setBusinessId(e.target.value)}>
            <option value="">이동 안 함</option>
            {businesses.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-[12px] font-bold text-ink-500">큰 문구 (선택)</span>
          <input className={inputClass} value={title} maxLength={60} onChange={(e) => setTitle(e.target.value)} placeholder="예) 겨울 보습 스파 오픈" />
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-[12px] font-bold text-ink-500">작은 문구 (선택)</span>
          <input className={inputClass} value={subtitle} maxLength={80} onChange={(e) => setSubtitle(e.target.value)} placeholder="예) 해피독 미용실 · 지금 예약하기" />
        </label>
      </div>
      <p className="text-[12px] text-ink-400">
        권장 크기: 가로 1000 × 세로 400 픽셀 (5:2 비율). 다른 비율은 가운데 기준으로 잘려 보여요. 영상은 소리 없이 자동 재생돼요.
      </p>
      {/^https?:\/\//.test(mediaUrl) && (
        <div className="max-w-[420px]">
          <p className="text-[12px] font-bold text-ink-500 mb-1">미리보기</p>
          <HomeBannerCarousel slides={[{ id: "preview", title, subtitle, mediaType: previewType, mediaUrl, businessId: null }]} />
        </div>
      )}
      {error && <p className="text-[13px] text-brand-600 font-bold">{error}</p>}
      <button disabled={loading || !mediaUrl.trim()} className="h-10 px-4 rounded-xl bg-ink-900 text-white text-sm font-bold disabled:opacity-50 self-start">
        {loading ? "추가 중..." : "배너 추가"}
      </button>
    </form>
  );
}

export function BannerRowActions({ id, active, isFirst, isLast }: { id: string; active: boolean; isFirst: boolean; isLast: boolean }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const btn = "px-2.5 py-1 rounded-lg text-[12px] font-bold bg-ink-100 text-ink-500 hover:bg-ink-200 disabled:opacity-40";

  async function act(method: "PATCH" | "DELETE", body?: unknown) {
    setLoading(true);
    const err = await send(`/api/owner/banners/${id}`, method, body);
    setLoading(false);
    if (err) window.alert(err);
    else router.refresh();
  }

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <button className={btn} disabled={loading || isFirst} onClick={() => act("PATCH", { move: "up" })} aria-label="앞으로">
        ▲
      </button>
      <button className={btn} disabled={loading || isLast} onClick={() => act("PATCH", { move: "down" })} aria-label="뒤로">
        ▼
      </button>
      <button
        className={`px-2.5 py-1 rounded-lg text-[12px] font-bold disabled:opacity-40 ${active ? "bg-mint-500/10 text-mint-500" : "bg-ink-100 text-ink-500"}`}
        disabled={loading}
        onClick={() => act("PATCH", { active: !active })}
      >
        {active ? "노출 중" : "숨김"}
      </button>
      <button
        className={btn}
        disabled={loading}
        onClick={() => {
          if (window.confirm("이 배너를 삭제할까요?")) act("DELETE");
        }}
      >
        삭제
      </button>
    </div>
  );
}
