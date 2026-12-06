"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { HomeBannerCarousel, youtubeId, type BannerSlide } from "@/components/HomeBannerCarousel";
import { guessBannerType } from "@/lib/banners";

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

export type BannerFormValues = {
  title: string;
  subtitle: string;
  mediaType: BannerSlide["mediaType"];
  mediaUrl: string;
  businessId: string | null;
};

export function AddBannerForm({ businesses, defaultBusinessId }: { businesses: { id: string; name: string }[]; defaultBusinessId?: string }) {
  return (
    <div className="rounded-2xl border border-ink-100 bg-white p-4 md:p-5">
      <h2 className="font-extrabold text-[15px] mb-3">새 광고 추가</h2>
      <BannerForm businesses={businesses} defaultBusinessId={defaultBusinessId} />
    </div>
  );
}

export function BannerForm({
  businesses,
  defaultBusinessId,
  bannerId,
  initial,
  onDone,
}: {
  businesses: { id: string; name: string }[];
  defaultBusinessId?: string;
  bannerId?: string;
  initial?: BannerFormValues;
  onDone?: () => void;
}) {
  const router = useRouter();
  const isEdit = !!bannerId;
  const [mediaUrl, setMediaUrl] = useState(initial?.mediaUrl ?? "");
  const [mediaType, setMediaType] = useState<string>(initial?.mediaType ?? "AUTO");
  const [title, setTitle] = useState(initial?.title ?? "");
  const [subtitle, setSubtitle] = useState(initial?.subtitle ?? "");
  const [businessId, setBusinessId] = useState(initial ? (initial.businessId ?? "") : (defaultBusinessId ?? ""));
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const previewType: BannerSlide["mediaType"] = mediaType !== "AUTO" ? (mediaType as BannerSlide["mediaType"]) : guessBannerType(mediaUrl);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    const payload = { mediaUrl, mediaType: mediaType === "AUTO" ? undefined : mediaType, title, subtitle, businessId };
    const err = isEdit ? await send(`/api/owner/banners/${bannerId}`, "PATCH", payload) : await send("/api/owner/banners", "POST", payload);
    setLoading(false);
    setError(err);
    if (!err) {
      if (!isEdit) {
        setMediaUrl("");
        setTitle("");
        setSubtitle("");
      }
      router.refresh();
      onDone?.();
    }
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-3">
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
      <div className="flex gap-2">
        <button disabled={loading || !mediaUrl.trim()} className="h-10 px-4 rounded-xl bg-ink-900 text-white text-sm font-bold disabled:opacity-50">
          {loading ? "저장 중..." : isEdit ? "수정 저장" : "광고 추가"}
        </button>
        {onDone && (
          <button type="button" onClick={onDone} className="h-10 px-4 rounded-xl bg-ink-100 text-ink-500 text-sm font-bold">
            취소
          </button>
        )}
      </div>
    </form>
  );
}

const TYPE_LABEL = { IMAGE: "이미지", VIDEO: "영상", YOUTUBE: "유튜브" } as const;

export function BannerListItem({
  banner,
  businesses,
  isFirst,
  isLast,
}: {
  banner: BannerFormValues & { id: string; active: boolean; businessName: string | null };
  businesses: { id: string; name: string }[];
  isFirst: boolean;
  isLast: boolean;
}) {
  const [editing, setEditing] = useState(false);
  const yt = banner.mediaType === "YOUTUBE" ? youtubeId(banner.mediaUrl) : null;

  return (
    <div className="px-4 md:px-5 py-4 border-b border-ink-50 last:border-b-0">
      <div className="flex flex-col md:flex-row md:items-center gap-3">
        <div className="relative w-full md:w-[200px] aspect-[5/2] rounded-xl overflow-hidden bg-ink-100 shrink-0">
          {banner.mediaType === "VIDEO" ? (
            <video src={banner.mediaUrl} muted playsInline preload="metadata" className="w-full h-full object-cover" />
          ) : (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={yt ? `https://img.youtube.com/vi/${yt}/hqdefault.jpg` : banner.mediaUrl} alt="" className="w-full h-full object-cover" />
          )}
          <span className="absolute top-1.5 left-1.5 text-[10px] font-bold text-white bg-black/40 rounded px-1.5 py-0.5">
            {TYPE_LABEL[banner.mediaType] ?? banner.mediaType}
          </span>
        </div>
        <div className="flex-1 min-w-0">
          <p className="font-bold truncate">{banner.title || <span className="text-ink-400">(문구 없음)</span>}</p>
          {banner.subtitle && <p className="text-xs text-ink-500 truncate">{banner.subtitle}</p>}
          <p className="text-xs text-ink-400 mt-1 truncate">연결 업체: {banner.businessName ?? "없음"}</p>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            onClick={() => setEditing((v) => !v)}
            className="px-2.5 py-1 rounded-lg text-[12px] font-bold bg-ink-900 text-white"
          >
            {editing ? "닫기" : "수정"}
          </button>
          <BannerRowActions id={banner.id} active={banner.active} isFirst={isFirst} isLast={isLast} />
        </div>
      </div>
      {editing && (
        <div className="mt-4 rounded-xl bg-ink-50/60 border border-ink-100 p-4">
          <BannerForm
            businesses={businesses}
            bannerId={banner.id}
            initial={{ title: banner.title, subtitle: banner.subtitle, mediaType: banner.mediaType, mediaUrl: banner.mediaUrl, businessId: banner.businessId }}
            onDone={() => setEditing(false)}
          />
        </div>
      )}
    </div>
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
