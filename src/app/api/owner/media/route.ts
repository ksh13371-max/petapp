import { NextResponse } from "next/server";
import { getSuperAdminSession } from "@/lib/auth";
import { createMediaFile, MAX_IMAGE_BYTES, MAX_VIDEO_BYTES, MEDIA_CHUNK_SIZE } from "@/lib/media";

/** 업로드 시작: 파일 종류·크기를 받아 저장 자리를 만든다. */
export async function POST(request: Request) {
  const session = await getSuperAdminSession();
  if (!session) return NextResponse.json({ error: "권한이 없습니다." }, { status: 403 });

  const { contentType, size } = (await request.json()) as { contentType?: string; size?: number };
  const type = (contentType ?? "").toLowerCase();
  const isImage = /^image\/(jpeg|png|webp|gif)$/.test(type);
  const isVideo = /^video\/(mp4|webm|quicktime)$/.test(type);
  if (!isImage && !isVideo) {
    return NextResponse.json({ error: "이미지(JPG·PNG·WEBP·GIF) 또는 영상(MP4·WEBM·MOV) 파일만 올릴 수 있어요." }, { status: 400 });
  }
  if (!Number.isInteger(size) || !size || size <= 0) return NextResponse.json({ error: "빈 파일이에요." }, { status: 400 });
  const max = isImage ? MAX_IMAGE_BYTES : MAX_VIDEO_BYTES;
  if (size > max) {
    return NextResponse.json({ error: `${isImage ? "이미지" : "영상"}는 ${max / 1024 / 1024}MB 이하만 올릴 수 있어요.` }, { status: 400 });
  }

  const file = await createMediaFile(type, size);
  return NextResponse.json({ id: file.id, chunkSize: MEDIA_CHUNK_SIZE, url: `/api/media/${file.id}` });
}
