"use client";

import { useRef, useState } from "react";
import { PawAvatar } from "@/components/Avatar";

export function HeroGallery({ images, heroColor, alt }: { images: string[]; heroColor: string; alt: string }) {
  const [index, setIndex] = useState(0);
  const ref = useRef<HTMLDivElement>(null);

  if (images.length === 0) {
    return (
      <div className="absolute inset-0 flex items-center justify-center" style={{ background: heroColor }}>
        <PawAvatar color="rgba(255,255,255,0.35)" size={80} />
      </div>
    );
  }

  return (
    <>
      <div
        ref={ref}
        onScroll={(e) => {
          const el = e.currentTarget;
          setIndex(Math.round(el.scrollLeft / el.clientWidth));
        }}
        className="absolute inset-0 flex overflow-x-auto snap-x snap-mandatory no-scrollbar"
        style={{ background: heroColor }}
      >
        {images.map((url, i) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img key={i} src={url} alt={alt} className="w-full h-full flex-none object-cover snap-center" />
        ))}
      </div>
      <span className="absolute bottom-3 right-3 text-xs font-bold bg-black/30 text-white px-2 py-1 rounded-full">
        {index + 1} / {images.length}
      </span>
    </>
  );
}
