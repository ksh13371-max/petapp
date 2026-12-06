import Link from "next/link";
import { notFound } from "next/navigation";
import { getBusinessSession } from "@/lib/auth";
import { getThreadById, listMessages, getCustomerById, getReservationForThread, getServiceById, getPetById } from "@/lib/queries";
import { formatDateKo, formatTime, reservationStatusLabel, reservationStatusStyle } from "@/lib/format";
import { Avatar } from "@/components/Avatar";
import { ChatPanel } from "@/components/ChatPanel";

export default async function AdminChatThreadPage({ params }: PageProps<"/admin/chat/[threadId]">) {
  const { threadId } = await params;
  const session = await getBusinessSession();
  const thread = await getThreadById(threadId);
  if (!thread || thread.businessId !== session!.sub) notFound();

  const customer = (await getCustomerById(thread.customerId))!;
  const messages = await listMessages(threadId);
  const reservation = await getReservationForThread(thread.businessId, thread.customerId);
  const [reservationService, reservationPet] = reservation
    ? await Promise.all([getServiceById(reservation.serviceMenuId), getPetById(reservation.petId)])
    : [undefined, undefined];

  return (
    <div className="max-w-3xl mx-auto px-4 py-5 md:px-8 md:py-8 h-[calc(100dvh-9.5rem)] md:h-dvh flex flex-col">
      <div className="flex items-center gap-3 mb-4">
        <Link href="/admin/chat" className="w-9 h-9 flex items-center justify-center rounded-full hover:bg-ink-50 text-ink-500">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
            <path d="M15 5 8 12l7 7" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </Link>
        <Avatar color="#6c57e8" size={38} label={customer.name} />
        <div>
          <p className="font-bold">{customer.name}</p>
          <p className="text-xs text-ink-400">{customer.phone}</p>
        </div>
      </div>

      {reservation && (
        <Link
          href="/admin/reservations"
          className="mb-3 rounded-2xl border border-ink-100 bg-white px-4 py-3 flex items-center gap-3 shrink-0 hover:bg-ink-50"
        >
          <span className={`text-[11px] font-bold px-2 py-0.5 rounded-full shrink-0 ${reservationStatusStyle(reservation.status)}`}>
            {reservationStatusLabel(reservation.status, reservation.canceledBy)}
          </span>
          <span className="text-sm min-w-0 truncate">
            <b>{reservationPet?.name}</b> · {reservationService?.name} · {formatDateKo(reservation.scheduledAt)}{" "}
            {formatTime(reservation.scheduledAt)}
            {reservation.requestNote ? ` · 요청: ${reservation.requestNote}` : ""}
          </span>
        </Link>
      )}

      <div className="flex-1 rounded-2xl border border-ink-100 bg-white overflow-hidden flex flex-col min-h-0">
        <ChatPanel threadId={threadId} selfRole="BUSINESS" initialMessages={messages} className="flex-1 min-h-0" />
      </div>
    </div>
  );
}
