import type { BannerMediaType } from "./queries";

export function guessBannerType(url: string): BannerMediaType {
  if (/youtube\.com|youtu\.be/.test(url)) return "YOUTUBE";
  if (/\.(mp4|webm|mov|m4v)(\?|#|$)/i.test(url)) return "VIDEO";
  return "IMAGE";
}
