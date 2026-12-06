export function won(amount: number) {
  return `${amount.toLocaleString("ko-KR")}원`;
}

const statusLabel: Record<string, string> = {
  PENDING_APPROVAL: "승인 대기",
  CONFIRMED: "예약 확정",
  COMPLETED: "완료",
  CANCELED: "취소됨",
};

const statusStyle: Record<string, string> = {
  PENDING_APPROVAL: "bg-amber-50 text-amber-600",
  CONFIRMED: "bg-mint-500/10 text-mint-500",
  COMPLETED: "bg-ink-100 text-ink-500",
  CANCELED: "bg-ink-100 text-ink-400",
};

export function reservationStatusLabel(status: string, canceledBy?: string | null) {
  if (status === "CANCELED") {
    if (canceledBy === "CUSTOMER") return "고객 취소";
    if (canceledBy === "BUSINESS" || canceledBy === "ADMIN") return "업체 취소";
  }
  return statusLabel[status] ?? status;
}

export function reservationStatusStyle(status: string) {
  return statusStyle[status] ?? "bg-ink-100 text-ink-500";
}

// 모든 날짜/시간은 한국 시간(Asia/Seoul, UTC+9, 서머타임 없음) 기준으로 표시한다.
// 서버(Vercel 등)는 보통 UTC로 돌기 때문에 Date#getHours() 같은 로컬 시간 함수를 쓰면 9시간 어긋난다.
const KST_OFFSET_MS = 9 * 60 * 60 * 1000;

function toKst(iso: string | Date) {
  return new Date(new Date(iso).getTime() + KST_OFFSET_MS);
}

/** 한국 시간 기준 날짜 키 (YYYY-MM-DD) */
export function kstDateKey(iso: string | Date) {
  return toKst(iso).toISOString().slice(0, 10);
}

export function formatDateKo(iso: string) {
  const d = toKst(iso);
  const days = ["일", "월", "화", "수", "목", "금", "토"];
  return `${d.getUTCMonth() + 1}월 ${d.getUTCDate()}일 (${days[d.getUTCDay()]})`;
}

export function formatTime(iso: string) {
  const d = toKst(iso);
  return `${String(d.getUTCHours()).padStart(2, "0")}:${String(d.getUTCMinutes()).padStart(2, "0")}`;
}

export function formatDateTimeKo(iso: string) {
  return `${formatDateKo(iso)} ${formatTime(iso)}`;
}

export function minutesSince(iso: string) {
  return Math.round((Date.now() - new Date(iso).getTime()) / 60000);
}

export function relativeMinutes(min: number) {
  if (min < 1) return "방금 전";
  if (min < 60) return `${min}분 전`;
  const h = Math.floor(min / 60);
  if (h < 24) return `${h}시간 전`;
  return `${Math.floor(h / 24)}일 전`;
}

/** 한국 시간 기준 하루 중 몇 분째인지 (예: 10:30 → 630) */
export function kstMinutesOfDay(iso: string | Date) {
  const d = toKst(iso);
  return d.getUTCHours() * 60 + d.getUTCMinutes();
}

/** "10:00" 같은 문자열 → 하루 중 몇 분째 */
export function hhmmToMinutes(hhmm: string) {
  const [h, m] = hhmm.split(":").map(Number);
  return (h || 0) * 60 + (m || 0);
}
