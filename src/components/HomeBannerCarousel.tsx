"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";

export type BannerSlide = {
  id: string;
  title: string;
  subtitle: string;
  mediaType: "IMAGE" | "VIDEO" | "YOUTUBE";
  mediaUrl: string;
  businessId: string | null;
};

const IMAGE_DURATION_MS = 4000;
const YOUTUBE_DURATION_MS = 15000;
const VIDEO_MAX_MS = 30000;

export function youtubeId(url: string): string | null {
  const m = url.match(/(?:youtube\.com\/(?:watch\?v=|shorts\/|embed\/)|youtu\.be\/)([\w-]{11})/);
  return m ? m[1] : null;
}

function SlideMedia({ slide, active, onVideoEnd }: { slide: BannerSlide; active: boolean; onVideoEnd: () => void }) {
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const v = videoRef.current;
    if (!v) return;
    if (active) {
      v.currentTime = 0;
      v.play().catch(() => {});
    } else {
      v.pause();
    }
  }, [active]);

  if (slide.mediaType === "VIDEO") {
    return (
      <video
        ref={videoRef}
        src={slide.mediaUrl}
        muted
        playsInline
        preload="metadata"
        onEnded={onVideoEnd}
        className="absolute inset-0 w-full h-full object-cover"
      />
    );
  }

  if (slide.mediaType === "YOUTUBE") {
    const id = youtubeId(slide.mediaUrl);
    if (!id) return <div className="absolute inset-0 bg-ink-100" />;
    return active ? (
      <iframe
        src={`https://www.youtube.com/embed/${id}?autoplay=1&mute=1&loop=1&playlist=${id}&controls=0&playsinline=1&modestbranding=1&rel=0`}
        allow="autoplay; encrypted-media"
        title={slide.title || "광고 영상"}
        className="absolute top-1/2 left-1/2 w-[180%] h-[180%] -translate-x-1/2 -translate-y-1/2 pointer-events-none"
      />
    ) : (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={`https://img.youtube.com/vi/${id}/hqdefault.jpg`} alt="" className="absolute inset-0 w-full h-full object-cover" />
    );
  }

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={slide.mediaUrl} alt={slide.title} draggable={false} className="absolute inset-0 w-full h-full object-cover select-none" />
  );
}

export function HomeBannerCarousel({ slides }: { slides: BannerSlide[] }) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [dragX, setDragX] = useState(0);
  const touchStart = useRef<{ x: number; y: number } | null>(null);
  const dragged = useRef(false);
  const count = slides.length;

  const go = useCallback((next: number) => setIndex(((next % count) + count) % count), [count]);
  const next = useCallback(() => go(index + 1), [go, index]);

  // 자동 롤링: 이미지 4초, 유튜브 15초, 영상은 끝나면 다음으로 (최대 30초)
  useEffect(() => {
    if (count <= 1 || paused) return;
    const type = slides[index]?.mediaType;
    const ms = type === "VIDEO" ? VIDEO_MAX_MS : type === "YOUTUBE" ? YOUTUBE_DURATION_MS : IMAGE_DURATION_MS;
    const t = setTimeout(next, ms);
    return () => clearTimeout(t);
  }, [index, paused, count, slides, next]);

  if (count === 0) return null;

  function onTouchStart(e: React.TouchEvent) {
    touchStart.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
    dragged.current = false;
    setPaused(true);
  }
  function onTouchMove(e: React.TouchEvent) {
    if (!touchStart.current) return;
    const dx = e.touches[0].clientX - touchStart.current.x;
    const dy = e.touches[0].clientY - touchStart.current.y;
    if (Math.abs(dx) > Math.abs(dy) && Math.abs(dx) > 6) {
      dragged.current = true;
      setDragX(dx);
    }
  }
  function onTouchEnd() {
    if (dragged.current && Math.abs(dragX) > 40) go(index + (dragX < 0 ? 1 : -1));
    setDragX(0);
    touchStart.current = null;
    setPaused(false);
  }

  return (
    <div
      className="relative w-full aspect-[5/2] rounded-2xl overflow-hidden bg-ink-100"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onTouchStart={onTouchStart}
      onTouchMove={onTouchMove}
      onTouchEnd={onTouchEnd}
      aria-roledescription="carousel"
      aria-label="광고 배너"
    >
      <div
        className={`flex h-full ${dragX ? "" : "transition-transform duration-500 ease-out"}`}
        style={{ transform: `translateX(calc(${-index * 100}% + ${dragX}px))` }}
      >
        {slides.map((s, i) => {
          const inner = (
            <>
              <SlideMedia slide={s} active={i === index} onVideoEnd={() => i === index && next()} />
              {(s.title || s.subtitle) && (
                <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/10 to-transparent flex flex-col justify-end p-4 pointer-events-none">
                  {s.title && <p className="text-white font-extrabold text-[16px] leading-snug drop-shadow">{s.title}</p>}
                  {s.subtitle && <p className="text-white/85 text-[12px] font-bold mt-0.5 drop-shadow">{s.subtitle}</p>}
                </div>
              )}
              <span className="absolute top-2.5 left-2.5 text-[10px] font-bold text-white/90 bg-black/30 rounded px-1.5 py-0.5 pointer-events-none">
                AD
              </span>
            </>
          );
          return s.businessId ? (
            <Link
              key={s.id}
              href={`/business/${s.businessId}`}
              draggable={false}
              onClick={(e) => {
                if (dragged.current) e.preventDefault();
              }}
              className="relative shrink-0 w-full h-full block"
              aria-hidden={i !== index}
              tabIndex={i === index ? 0 : -1}
            >
              {inner}
            </Link>
          ) : (
            <div key={s.id} className="relative shrink-0 w-full h-full" aria-hidden={i !== index}>
              {inner}
            </div>
          );
        })}
      </div>

      {count > 1 && (
        <>
          <span className="absolute bottom-2.5 right-2.5 text-[11px] font-bold text-white bg-black/40 rounded-full px-2 py-0.5 tabular-nums pointer-events-none">
            {index + 1} / {count}
          </span>
          <button
            type="button"
            aria-label="이전 배너"
            onClick={() => go(index - 1)}
            className="hidden md:flex absolute left-2 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-black/30 text-white items-center justify-center"
          >
            ‹
          </button>
          <button
            type="button"
            aria-label="다음 배너"
            onClick={() => go(index + 1)}
            className="hidden md:flex absolute right-2 top-1/2 -translate-y-1/2 w-7 h-7 rounded-full bg-black/30 text-white items-center justify-center"
          >
            ›
          </button>
        </>
      )}
    </div>
  );
}
