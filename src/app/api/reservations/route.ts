import { NextResponse } from "next/server";
import { getCustomerSession } from "@/lib/auth";
import {
  getServiceById,
  getPetById,
  getBusinessById,
  listOptionsByBusiness,
  createReservation,
  getOrCreateThread,
  sendMessage,
  hasActiveReservationAt,
} from "@/lib/queries";
import { formatDateTimeKo } from "@/lib/format";

export async function POST(request: Request) {
  const session = await getCustomerSession();
  if (!session) return NextResponse.json({ error: "로그인이 필요합니다." }, { status: 401 });

  const body = await request.json();
  const { petId, serviceMenuId, scheduledAt, requestNote, optionIds, staffName } = body as {
    petId: string;
    serviceMenuId: string;
    scheduledAt: string;
    requestNote?: string;
    optionIds?: string[];
    staffName?: string;
  };

  const when = new Date(scheduledAt);
  if (!scheduledAt || Number.isNaN(when.getTime())) {
    return NextResponse.json({ error: "예약 일시가 올바르지 않습니다." }, { status: 400 });
  }
  if (when.getTime() < Date.now()) {
    return NextResponse.json({ error: "지난 시간에는 예약할 수 없어요." }, { status: 400 });
  }
  const scheduledIso = when.toISOString();

  const service = await getServiceById(serviceMenuId);
  const pet = await getPetById(petId);
  if (!service || !pet || pet.customerId !== session.sub) {
    return NextResponse.json({ error: "잘못된 요청입니다." }, { status: 400 });
  }

  if (await hasActiveReservationAt(session.sub, scheduledIso)) {
    return NextResponse.json({ error: "같은 시간에 이미 예약이 있어요." }, { status: 409 });
  }

  const business = await getBusinessById(service.businessId);
  const businessOptions = await listOptionsByBusiness(service.businessId);
  const selectedOptions = businessOptions.filter((o) => (optionIds ?? []).includes(o.id));
  const totalPrice = service.price + selectedOptions.reduce((sum, o) => sum + o.price, 0);

  const reservation = await createReservation({
    businessId: service.businessId,
    customerId: session.sub,
    petId,
    serviceMenuId,
    scheduledAt: scheduledIso,
    requestNote: requestNote ?? "",
    totalPrice,
    depositPrice: business?.depositPrice ?? 20000,
    staffName: staffName || "담당자",
    optionIds: selectedOptions.map((o) => o.id),
  });

  const thread = await getOrCreateThread(service.businessId, session.sub, reservation.id);
  await sendMessage(
    thread.id,
    "BUSINESS",
    `예약이 접수됐어요! ${pet.name} · ${service.name} · ${formatDateTimeKo(scheduledIso)}\n확인 후 빠르게 안내드릴게요 🐾`
  );

  return NextResponse.json({ reservation });
}
