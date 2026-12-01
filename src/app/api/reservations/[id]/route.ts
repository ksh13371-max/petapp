import { NextResponse } from "next/server";
import { getBusinessSession, getCustomerSession, getSuperAdminSession } from "@/lib/auth";
import { getReservationById, updateReservationStatus, type ReservationStatus } from "@/lib/queries";

const VALID_STATUSES: ReservationStatus[] = ["PENDING_APPROVAL", "CONFIRMED", "COMPLETED", "CANCELED"];

export async function PATCH(request: Request, ctx: RouteContext<"/api/reservations/[id]">) {
  const { id } = await ctx.params;
  const reservation = await getReservationById(id);
  if (!reservation) return NextResponse.json({ error: "예약을 찾을 수 없습니다." }, { status: 404 });

  const { status } = (await request.json()) as { status: ReservationStatus };
  if (!VALID_STATUSES.includes(status)) {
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

  const updated = await updateReservationStatus(id, status);
  return NextResponse.json({ reservation: updated });
}
