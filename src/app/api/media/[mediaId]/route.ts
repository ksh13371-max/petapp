import { getMediaFile, MEDIA_CHUNK_SIZE, readMediaChunk } from "@/lib/media";

/** 업로드된 광고 이미지·영상 보내주기. 영상 탐색(Range 요청)도 지원하고, 한 번 받으면 CDN·브라우저에 오래 캐시된다. */
export async function GET(request: Request, ctx: RouteContext<"/api/media/[mediaId]">) {
  const { mediaId } = await ctx.params;
  const file = await getMediaFile(mediaId);
  if (!file || !file.complete) return new Response("Not found", { status: 404 });

  const size = file.size;
  let start = 0;
  let end = size - 1;
  let partial = false;
  const range = request.headers.get("range");
  const m = range?.match(/^bytes=(\d*)-(\d*)$/);
  if (m && (m[1] || m[2])) {
    if (m[1]) {
      start = Number(m[1]);
      end = m[2] ? Math.min(Number(m[2]), size - 1) : size - 1;
    } else {
      start = Math.max(0, size - Number(m[2]));
    }
    if (start > end || start >= size) {
      return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${size}` } });
    }
    partial = true;
  }

  const firstChunk = Math.floor(start / MEDIA_CHUNK_SIZE);
  const lastChunk = Math.floor(end / MEDIA_CHUNK_SIZE);
  let current = firstChunk;
  const stream = new ReadableStream<Uint8Array>({
    async pull(controller) {
      if (current > lastChunk) {
        controller.close();
        return;
      }
      const data = await readMediaChunk(mediaId, current);
      if (!data) {
        controller.error(new Error("missing chunk"));
        return;
      }
      const chunkStart = current * MEDIA_CHUNK_SIZE;
      const from = Math.max(start - chunkStart, 0);
      const to = Math.min(end - chunkStart + 1, data.length);
      controller.enqueue(new Uint8Array(data.subarray(from, to)));
      current++;
    },
  });

  const headers: Record<string, string> = {
    "Content-Type": file.contentType,
    "Content-Length": String(end - start + 1),
    "Accept-Ranges": "bytes",
    "Cache-Control": "public, max-age=31536000, immutable",
  };
  if (partial) headers["Content-Range"] = `bytes ${start}-${end}/${size}`;
  return new Response(stream, { status: partial ? 206 : 200, headers });
}
