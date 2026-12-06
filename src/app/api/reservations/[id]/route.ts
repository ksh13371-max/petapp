import { NextResponse } from "next/server";
import { getBusinessSession, getCustomerSession, getSuperAdminSession } from "@/lib/auth";
import {
  canTransition,
  getOrCreateThread,
  getPetById,
  getReservationById,
  getServiceById,
  sendMessage,
  updateReservationStatus,
  type Reservation,
  type ReservationStatus,
} from "@/lib/queries";
import { formatDateTimeKo } from "@/lib/format";

const VALID_STATUSES: ReservationStatus[] = ["PENDING_APPROVAL", "CONFIRMED", "COMPLETED", "CANCELED"];

export async function PATCH(request: Request, ctx: RouteContext<"/api/reservations/[id]">) {
  const { id } = await ctx.params;
  const reservation = await getReservationById(id);
  if (!reservation) return NextResponse.json({ error: "예약을 찾을 수 없습니다." }, { status: 404 });

  const { status } = ((await request.json().catch(() => ({}))) ?? {}) as { status?: ReservationStatus };
  if (!status || !VALID_STATUSES.includes(status)) {
    return NextResponse.json({ error: "올바르지 않은 예약 상태입니다." }, { status: 400 });
  }

  const superAdminSession = await getSuperAdminSession();
  const businessSession = await getBusinessSession();
  const customerSession = await getCustomerSession();

  const isSuperAdmin = !!superAdminSession;
  const isOwnerBusiness = !!businessSession && businessSession.sub === reservation.businessId;
  const isOwnerCustomer = !!customerSession && customerSession.sub === reservation.customerId;
  const isStaff = isSuperAdmin || isOwnerBusiness;

  if (!isStaff && !isOwnerCustomer) {
    return NextResponse.json({ error: "권한이 없습니다." }, { status: 403 });
  }

  if (!isStaff) {
    if (status !== "CANCELED") {
      return NextResponse.json({ error: "고객은 취소만 할 수 있습니다." }, { status: 403 });
    }
    // 이미 완료된 예약의 취소는 최고 관리자와 사업자만 할 수 있다.
    if (reservation.status === "COMPLETED") {
      return NextResponse.json({ error: "이용이 완료된 예약은 업체에 문의해 취소해 주세요." }, { status: 403 });
    }
  }

  if (!canTransition(reservation.status, status)) {
    const msg =
      reservation.status === "CANCELED"
        ? "이미 취소된 예약이에요."
        : reservation.status === status
          ? "이미 처리된 예약이에요."
          : "지금 상태에서는 바꿀 수 없는 예약이에요.";
    return NextResponse.json({ error: msg }, { status: 409 });
  }

  // 업체(또는 최고관리자)가 처리하면 업체 쪽, 고객이 직접 취소하면 고객 쪽으로 기록한다.
  const actor: "BUSINESS" | "CUSTOMER" = isStaff ? "BUSINESS" : "CUSTOMER";
  const canceledBy: Reservation["canceledBy"] = isOwnerBusiness ? "BUSINESS" : isSuperAdmin ? "ADMIN" : "CUSTOMER";

  const updated = await updateReservationStatus(id, reservation.status, status, canceledBy);
  if (!updated) {
    return NextResponse.json({ error: "다른 곳에서 먼저 처리된 예약이에요. 새로고침 해주세요." }, { status: 409 });
  }

  // 상태가 바뀌면 채팅방에 안내 메시지를 남겨 상대방이 바로 알 수 있게 한다.
  try {
    const [pet, service] = await Promise.all([getPetById(updated.petId), getServiceById(updated.serviceMenuId)]);
    const summary = `${pet?.name ?? "반려견"} · ${service?.name ?? "예약"} · ${formatDateTimeKo(updated.scheduledAt)}`;
    const text = statusChangeMessage(reservation.status, status, actor, summary);
    if (text) {
      const thread = await getOrCreateThread(updated.businessId, updated.customerId, updated.id);
      await sendMessage(thread.id, actor, text);
    }
  } catch (err) {
    console.error("예약 상태 안내 메시지 전송 실패", err);
  }

  return NextResponse.json({ reservation: updated });
}

function statusChangeMessage(
  from: ReservationStatus,
  to: ReservationStatus,
  actor: "BUSINESS" | "CUSTOMER",
  summary: string
): string | null {
  if (to === "CONFIRMED") return `예약이 확정됐어요! ✅\n${summary}\n방문 시간에 맞춰 와주세요 🐾`;
  if (to === "COMPLETED") return `이용이 완료됐어요. 오늘도 고마워요 🐶\n${summary}`;
  if (to === "CANCELED") {
    if (actor === "CUSTOMER") return `[예약 취소] 고객님이 예약을 취소했어요.\n${summary}`;
    if (from === "PENDING_APPROVAL") return `죄송해요, 이번 예약은 받기 어려워요 🙏\n${summary}\n다른 시간으로 다시 예약해 주세요.`;
    return `예약이 업체 사정으로 취소됐어요 🙏\n${summary}\n궁금한 점은 이 채팅으로 물어봐 주세요.`;
  }
  return null;
}
