import { db, newId, withTransaction } from "./db";
import { kstDateKey } from "./format";

export type Business = {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  district: string;
  address: string;
  phone: string;
  description: string;
  heroColor: string;
  categories: string;
  openTime: string;
  closeTime: string;
  rating: number;
  reviewCount: number;
  status: "ACTIVE" | "SUSPENDED";
  depositPrice: number;
  createdAt: string;
};

export type Staff = { id: string; businessId: string; name: string };
export type BusinessImage = { id: string; businessId: string; url: string; sortOrder: number; createdAt: string };
export type Review = { id: string; businessId: string; authorName: string; rating: number; content: string; createdAt: string };

export type PlatformAdmin = {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  createdAt: string;
};

export type ServiceMenu = {
  id: string;
  businessId: string;
  name: string;
  description: string;
  price: number;
  durationMin: number;
  category: string;
  sortOrder: number;
};

export type ServiceOption = { id: string; businessId: string; name: string; price: number };

export type Customer = {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  phone: string;
  createdAt: string;
};

export type Pet = {
  id: string;
  customerId: string;
  name: string;
  breed: string;
  weightKg: number;
  age: number;
  avatarColor: string;
  note: string;
};

export type ReservationStatus = "PENDING_APPROVAL" | "CONFIRMED" | "COMPLETED" | "CANCELED";

export type Reservation = {
  id: string;
  businessId: string;
  customerId: string;
  petId: string;
  serviceMenuId: string;
  staffName: string;
  scheduledAt: string;
  status: ReservationStatus;
  requestNote: string;
  totalPrice: number;
  depositPrice: number;
  depositPaid: number;
  createdAt: string;
  completedAt: string | null;
  /** 누가 취소했는지: CUSTOMER(고객 취소) / BUSINESS(업체 거절·취소) / ADMIN. 예전 데이터는 null */
  canceledBy: "CUSTOMER" | "BUSINESS" | "ADMIN" | null;
};

export type ChatThread = {
  id: string;
  businessId: string;
  customerId: string;
  reservationId: string | null;
  lastMessageAt: string;
  customerUnread: number;
  businessUnread: number;
};

export type ChatMessage = {
  id: string;
  threadId: string;
  senderType: "CUSTOMER" | "BUSINESS";
  content: string;
  createdAt: string;
};

export type Stay = {
  id: string;
  businessId: string;
  petId: string;
  checkIn: string;
  checkOut: string;
  status: "CHECKED_IN" | "CHECKED_OUT" | "RESERVED";
};

export type Notice = { id: string; businessId: string; title: string; body: string; createdAt: string };

// ---------- Business ----------
export async function createBusiness(
  data: Omit<Business, "id" | "createdAt" | "status" | "depositPrice"> & {
    status?: Business["status"];
    depositPrice?: number;
  }
): Promise<Business> {
  const id = newId("biz");
  const createdAt = new Date().toISOString();
  const status = data.status ?? "ACTIVE";
  const depositPrice = data.depositPrice ?? 20000;
  await db
    .prepare(
      `INSERT INTO businesses (id, name, email, password_hash, district, address, phone, description, hero_color, categories, open_time, close_time, rating, review_count, status, deposit_price, created_at)
       VALUES (@id, @name, @email, @passwordHash, @district, @address, @phone, @description, @heroColor, @categories, @openTime, @closeTime, @rating, @reviewCount, @status, @depositPrice, @createdAt)`
    )
    .run({ id, createdAt, status, depositPrice, ...data });
  return (await getBusinessById(id))!;
}

export async function updateBusinessSettings(
  id: string,
  data: Partial<Pick<Business, "description" | "openTime" | "closeTime" | "depositPrice" | "phone" | "address" | "heroColor">>
): Promise<Business | undefined> {
  const current = await getBusinessById(id);
  if (!current) return undefined;
  const cleaned = Object.fromEntries(Object.entries(data).filter(([, v]) => v !== undefined));
  const merged = { ...current, ...cleaned };
  await db
    .prepare(
      `UPDATE businesses SET description = @description, open_time = @openTime, close_time = @closeTime,
        deposit_price = @depositPrice, phone = @phone, address = @address, hero_color = @heroColor
       WHERE id = @id`
    )
    .run({
      id,
      description: merged.description,
      openTime: merged.openTime,
      closeTime: merged.closeTime,
      depositPrice: merged.depositPrice,
      phone: merged.phone,
      address: merged.address,
      heroColor: merged.heroColor,
    });
  return getBusinessById(id);
}

export async function getBusinessByEmail(email: string): Promise<Business | undefined> {
  return db.prepare(`SELECT * FROM businesses WHERE email = ?`).get(email);
}

export async function getBusinessById(id: string): Promise<Business | undefined> {
  return db.prepare(`SELECT * FROM businesses WHERE id = ?`).get(id);
}

export async function listBusinesses(): Promise<Business[]> {
  return db.prepare(`SELECT * FROM businesses WHERE status = 'ACTIVE' ORDER BY created_at DESC`).all();
}

export async function listBusinessesByCategory(categoryCode: string): Promise<Business[]> {
  const all = await listBusinesses();
  return all.filter((b) =>
    b.categories
      .split(",")
      .map((c) => c.trim())
      .includes(categoryCode)
  );
}

export async function listAllBusinesses(): Promise<Business[]> {
  return db.prepare(`SELECT * FROM businesses ORDER BY created_at DESC`).all();
}

export async function updateBusinessStatus(id: string, status: Business["status"]): Promise<Business | undefined> {
  await db.prepare(`UPDATE businesses SET status = ? WHERE id = ?`).run(status, id);
  return getBusinessById(id);
}

export async function deleteBusiness(id: string): Promise<void> {
  await db.prepare(`DELETE FROM businesses WHERE id = ?`).run(id);
}

// ---------- Platform admin (owner) ----------
export async function createPlatformAdmin(data: Omit<PlatformAdmin, "id" | "createdAt">): Promise<PlatformAdmin> {
  const id = newId("adm");
  const createdAt = new Date().toISOString();
  await db
    .prepare(`INSERT INTO platform_admins (id, name, email, password_hash, created_at) VALUES (@id, @name, @email, @passwordHash, @createdAt)`)
    .run({ id, createdAt, ...data });
  return (await getPlatformAdminById(id))!;
}

export async function getPlatformAdminByEmail(email: string): Promise<PlatformAdmin | undefined> {
  return db.prepare(`SELECT * FROM platform_admins WHERE email = ?`).get(email);
}

export async function getPlatformAdminById(id: string): Promise<PlatformAdmin | undefined> {
  return db.prepare(`SELECT * FROM platform_admins WHERE id = ?`).get(id);
}

export async function listServicesByBusiness(businessId: string): Promise<ServiceMenu[]> {
  return db
    .prepare(`SELECT * FROM service_menus WHERE business_id = ? ORDER BY sort_order ASC, price ASC`)
    .all(businessId);
}

export async function getServiceById(id: string): Promise<ServiceMenu | undefined> {
  return db.prepare(`SELECT * FROM service_menus WHERE id = ?`).get(id);
}

export async function createServiceMenu(data: Omit<ServiceMenu, "id">): Promise<ServiceMenu> {
  const id = newId("svc");
  await db
    .prepare(
      `INSERT INTO service_menus (id, business_id, name, description, price, duration_min, category, sort_order)
       VALUES (@id, @businessId, @name, @description, @price, @durationMin, @category, @sortOrder)`
    )
    .run({ id, ...data });
  return (await getServiceById(id))!;
}

export async function listOptionsByBusiness(businessId: string): Promise<ServiceOption[]> {
  return db.prepare(`SELECT * FROM service_options WHERE business_id = ?`).all(businessId);
}

export async function createServiceOption(data: Omit<ServiceOption, "id">): Promise<ServiceOption> {
  const id = newId("opt");
  await db
    .prepare(`INSERT INTO service_options (id, business_id, name, price) VALUES (@id, @businessId, @name, @price)`)
    .run({ id, ...data });
  return db.prepare(`SELECT * FROM service_options WHERE id = ?`).get(id);
}

export async function listNoticesByBusiness(businessId: string): Promise<Notice[]> {
  return db.prepare(`SELECT * FROM notices WHERE business_id = ? ORDER BY created_at DESC`).all(businessId);
}

export async function createNotice(data: Omit<Notice, "id" | "createdAt">): Promise<Notice> {
  const id = newId("ntc");
  const createdAt = new Date().toISOString();
  await db
    .prepare(`INSERT INTO notices (id, business_id, title, body, created_at) VALUES (@id, @businessId, @title, @body, @createdAt)`)
    .run({ id, createdAt, ...data });
  return db.prepare(`SELECT * FROM notices WHERE id = ?`).get(id);
}

export async function updateServiceMenu(
  businessId: string,
  id: string,
  data: { name: string; description: string; price: number; durationMin: number }
): Promise<boolean> {
  const res = await db
    .prepare(
      `UPDATE service_menus SET name = @name, description = @description, price = @price, duration_min = @durationMin
       WHERE id = @id AND business_id = @businessId`
    )
    .run({ ...data, id, businessId });
  return res.changes > 0;
}

export async function updateServiceOption(businessId: string, id: string, data: { name: string; price: number }): Promise<boolean> {
  const res = await db
    .prepare(`UPDATE service_options SET name = @name, price = @price WHERE id = @id AND business_id = @businessId`)
    .run({ ...data, id, businessId });
  return res.changes > 0;
}

export async function updateNotice(businessId: string, id: string, data: { title: string; body: string }): Promise<boolean> {
  const res = await db
    .prepare(`UPDATE notices SET title = @title, body = @body WHERE id = @id AND business_id = @businessId`)
    .run({ ...data, id, businessId });
  return res.changes > 0;
}

export async function updateStaff(businessId: string, id: string, data: { name: string }): Promise<boolean> {
  const res = await db
    .prepare(`UPDATE staff SET name = @name WHERE id = @id AND business_id = @businessId`)
    .run({ ...data, id, businessId });
  return res.changes > 0;
}

export async function deleteNotice(id: string): Promise<void> {
  await db.prepare(`DELETE FROM notices WHERE id = ?`).run(id);
}

export async function deleteServiceMenu(id: string): Promise<void> {
  await db.prepare(`DELETE FROM service_menus WHERE id = ?`).run(id);
}

export async function deleteServiceOption(id: string): Promise<void> {
  await db.prepare(`DELETE FROM service_options WHERE id = ?`).run(id);
}

// ---------- Staff ----------
export async function listStaffByBusiness(businessId: string): Promise<Staff[]> {
  return db.prepare(`SELECT * FROM staff WHERE business_id = ? ORDER BY name ASC`).all(businessId);
}

export async function createStaff(data: Omit<Staff, "id">): Promise<Staff> {
  const id = newId("stf");
  await db.prepare(`INSERT INTO staff (id, business_id, name) VALUES (@id, @businessId, @name)`).run({ id, ...data });
  return db.prepare(`SELECT * FROM staff WHERE id = ?`).get(id);
}

export async function deleteStaff(id: string): Promise<void> {
  await db.prepare(`DELETE FROM staff WHERE id = ?`).run(id);
}

// ---------- Business images (gallery) ----------
export async function listImagesByBusiness(businessId: string): Promise<BusinessImage[]> {
  return db.prepare(`SELECT * FROM business_images WHERE business_id = ? ORDER BY sort_order ASC, created_at ASC`).all(businessId);
}

export async function createBusinessImage(data: { businessId: string; url: string; sortOrder?: number }): Promise<BusinessImage> {
  const id = newId("img");
  const createdAt = new Date().toISOString();
  await db
    .prepare(
      `INSERT INTO business_images (id, business_id, url, sort_order, created_at) VALUES (@id, @businessId, @url, @sortOrder, @createdAt)`
    )
    .run({ id, createdAt, sortOrder: data.sortOrder ?? 0, businessId: data.businessId, url: data.url });
  return db.prepare(`SELECT * FROM business_images WHERE id = ?`).get(id);
}

export async function deleteBusinessImage(id: string): Promise<void> {
  await db.prepare(`DELETE FROM business_images WHERE id = ?`).run(id);
}

// ---------- Reviews ----------
export async function listReviewsByBusiness(businessId: string): Promise<Review[]> {
  return db.prepare(`SELECT * FROM reviews WHERE business_id = ? ORDER BY created_at DESC`).all(businessId);
}

export async function createReview(data: Omit<Review, "id" | "createdAt">): Promise<Review> {
  const id = newId("rev");
  const createdAt = new Date().toISOString();
  await db
    .prepare(
      `INSERT INTO reviews (id, business_id, author_name, rating, content, created_at) VALUES (@id, @businessId, @authorName, @rating, @content, @createdAt)`
    )
    .run({ id, createdAt, ...data });
  return db.prepare(`SELECT * FROM reviews WHERE id = ?`).get(id);
}

export async function deleteReview(id: string): Promise<void> {
  await db.prepare(`DELETE FROM reviews WHERE id = ?`).run(id);
}

// ---------- Customer ----------
export async function createCustomer(data: Omit<Customer, "id" | "createdAt">): Promise<Customer> {
  const id = newId("cus");
  const createdAt = new Date().toISOString();
  await db
    .prepare(
      `INSERT INTO customers (id, name, email, password_hash, phone, created_at) VALUES (@id, @name, @email, @passwordHash, @phone, @createdAt)`
    )
    .run({ id, createdAt, ...data });
  return (await getCustomerById(id))!;
}

export async function getCustomerByEmail(email: string): Promise<Customer | undefined> {
  return db.prepare(`SELECT * FROM customers WHERE email = ?`).get(email);
}

export async function getCustomerById(id: string): Promise<Customer | undefined> {
  return db.prepare(`SELECT * FROM customers WHERE id = ?`).get(id);
}

export async function listPetsByCustomer(customerId: string): Promise<Pet[]> {
  return db.prepare(`SELECT * FROM pets WHERE customer_id = ?`).all(customerId);
}

export async function getPetById(id: string): Promise<Pet | undefined> {
  return db.prepare(`SELECT * FROM pets WHERE id = ?`).get(id);
}

export async function createPet(data: Omit<Pet, "id">): Promise<Pet> {
  const id = newId("pet");
  await db
    .prepare(
      `INSERT INTO pets (id, customer_id, name, breed, weight_kg, age, avatar_color, note)
       VALUES (@id, @customerId, @name, @breed, @weightKg, @age, @avatarColor, @note)`
    )
    .run({ id, ...data });
  return (await getPetById(id))!;
}

// ---------- Reservations ----------
/** 같은 고객이 같은 시각에 이미 잡아 둔(취소되지 않은) 예약이 있는지 */
export async function hasActiveReservationAt(customerId: string, scheduledAt: string) {
  const row = await db
    .prepare(
      `SELECT id FROM reservations
       WHERE customer_id = ? AND status <> 'CANCELED' AND scheduled_at::timestamptz = ?::timestamptz
       LIMIT 1`
    )
    .get(customerId, scheduledAt);
  return !!row;
}

export async function createReservation(data: {
  businessId: string;
  customerId: string;
  petId: string;
  serviceMenuId: string;
  scheduledAt: string;
  requestNote: string;
  totalPrice: number;
  depositPrice: number;
  staffName: string;
  optionIds: string[];
}): Promise<Reservation> {
  const id = newId("rsv");
  const createdAt = new Date().toISOString();

  await withTransaction(async (tx) => {
    await tx
      .prepare(
        `INSERT INTO reservations (id, business_id, customer_id, pet_id, service_menu_id, staff_name, scheduled_at, request_note, total_price, deposit_price, deposit_paid, status, created_at)
         VALUES (@id, @businessId, @customerId, @petId, @serviceMenuId, @staffName, @scheduledAt, @requestNote, @totalPrice, @depositPrice, 1, 'PENDING_APPROVAL', @createdAt)`
      )
      .run({
        id,
        createdAt,
        businessId: data.businessId,
        customerId: data.customerId,
        petId: data.petId,
        serviceMenuId: data.serviceMenuId,
        staffName: data.staffName,
        scheduledAt: data.scheduledAt,
        requestNote: data.requestNote,
        totalPrice: data.totalPrice,
        depositPrice: data.depositPrice,
      });
    for (const optionId of data.optionIds) {
      await tx
        .prepare(`INSERT INTO reservation_options (id, reservation_id, service_option_id) VALUES (?, ?, ?)`)
        .run(newId("rso"), id, optionId);
    }
  });

  return (await getReservationById(id))!;
}

export async function getReservationById(id: string): Promise<Reservation | undefined> {
  return db.prepare(`SELECT * FROM reservations WHERE id = ?`).get(id);
}

export async function getReservationOptionNames(reservationId: string): Promise<ServiceOption[]> {
  return db
    .prepare(
      `SELECT so.* FROM reservation_options ro JOIN service_options so ON so.id = ro.service_option_id WHERE ro.reservation_id = ?`
    )
    .all(reservationId);
}

export type ReservationFull = Reservation & {
  petName: string;
  petBreed: string;
  customerName: string;
  businessName: string;
  serviceName: string;
  servicePrice: number;
};

export async function listReservationsByBusiness(businessId: string): Promise<ReservationFull[]> {
  return db
    .prepare(
      `SELECT r.*, p.name as pet_name, p.breed as pet_breed, c.name as customer_name, b.name as business_name,
              sm.name as service_name, sm.price as service_price
       FROM reservations r
       JOIN pets p ON p.id = r.pet_id
       JOIN customers c ON c.id = r.customer_id
       JOIN businesses b ON b.id = r.business_id
       JOIN service_menus sm ON sm.id = r.service_menu_id
       WHERE r.business_id = ?
       ORDER BY r.scheduled_at ASC`
    )
    .all(businessId);
}

export async function listReservationsByCustomer(customerId: string): Promise<ReservationFull[]> {
  return db
    .prepare(
      `SELECT r.*, p.name as pet_name, p.breed as pet_breed, c.name as customer_name, b.name as business_name,
              sm.name as service_name, sm.price as service_price
       FROM reservations r
       JOIN pets p ON p.id = r.pet_id
       JOIN customers c ON c.id = r.customer_id
       JOIN businesses b ON b.id = r.business_id
       JOIN service_menus sm ON sm.id = r.service_menu_id
       WHERE r.customer_id = ?
       ORDER BY r.scheduled_at DESC`
    )
    .all(customerId);
}

export async function getNextReservationForCustomer(customerId: string): Promise<ReservationFull | undefined> {
  const nowIso = new Date().toISOString();
  const all = await listReservationsByCustomer(customerId);
  return all
    .filter((r) => r.status !== "CANCELED" && r.status !== "COMPLETED" && r.scheduledAt >= nowIso)
    .sort((a, b) => a.scheduledAt.localeCompare(b.scheduledAt))[0];
}

/** 예약 상태가 바뀔 수 있는 방향. 취소된 예약은 다시 살릴 수 없다. */
const ALLOWED_TRANSITIONS: Record<ReservationStatus, ReservationStatus[]> = {
  PENDING_APPROVAL: ["CONFIRMED", "CANCELED"],
  CONFIRMED: ["COMPLETED", "CANCELED"],
  COMPLETED: ["CANCELED"],
  CANCELED: [],
};

export function canTransition(from: ReservationStatus, to: ReservationStatus) {
  return ALLOWED_TRANSITIONS[from]?.includes(to) ?? false;
}

/**
 * 예약 상태를 바꾼다. 다른 요청이 먼저 상태를 바꿨다면(동시에 두 번 누른 경우 등) 바꾸지 않고 undefined 를 돌려준다.
 */
export async function updateReservationStatus(
  id: string,
  fromStatus: ReservationStatus,
  status: ReservationStatus,
  canceledBy: Reservation["canceledBy"] = null
) {
  const completedAt = status === "COMPLETED" ? new Date().toISOString() : null;
  const { changes } = await db
    .prepare(
      `UPDATE reservations SET status = ?, completed_at = COALESCE(?, completed_at), canceled_by = ? WHERE id = ? AND status = ?`
    )
    .run(status, completedAt, status === "CANCELED" ? canceledBy : null, id, fromStatus);
  if (changes === 0) return undefined;
  return getReservationById(id);
}

/** 채팅방 상단에 보여줄 예약: 다가오는 진행 중 예약 → 없으면 가장 최근에 신청한 예약 */
export async function getReservationForThread(businessId: string, customerId: string): Promise<Reservation | undefined> {
  const nowIso = new Date().toISOString();
  const upcoming: Reservation | undefined = await db
    .prepare(
      `SELECT * FROM reservations
       WHERE business_id = ? AND customer_id = ? AND status IN ('PENDING_APPROVAL', 'CONFIRMED')
         AND scheduled_at::timestamptz >= ?::timestamptz
       ORDER BY scheduled_at::timestamptz ASC LIMIT 1`
    )
    .get(businessId, customerId, nowIso);
  if (upcoming) return upcoming;
  return db
    .prepare(`SELECT * FROM reservations WHERE business_id = ? AND customer_id = ? ORDER BY created_at DESC LIMIT 1`)
    .get(businessId, customerId);
}

// ---------- Stays ----------
export async function listStaysByBusiness(businessId: string): Promise<(Stay & { petName: string; petBreed: string })[]> {
  return db
    .prepare(
      `SELECT s.*, p.name as pet_name, p.breed as pet_breed FROM stays s JOIN pets p ON p.id = s.pet_id WHERE s.business_id = ? ORDER BY check_in ASC`
    )
    .all(businessId);
}

export async function createStay(data: Omit<Stay, "id">) {
  const id = newId("stay");
  await db
    .prepare(
      `INSERT INTO stays (id, business_id, pet_id, check_in, check_out, status) VALUES (@id, @businessId, @petId, @checkIn, @checkOut, @status)`
    )
    .run({ id, ...data });
}

// ---------- Chat ----------
export async function getOrCreateThread(businessId: string, customerId: string, reservationId?: string): Promise<ChatThread> {
  const existing: ChatThread | undefined = await db
    .prepare(`SELECT * FROM chat_threads WHERE business_id = ? AND customer_id = ?`)
    .get(businessId, customerId);
  if (existing) {
    if (reservationId && !existing.reservationId) {
      await db.prepare(`UPDATE chat_threads SET reservation_id = ? WHERE id = ?`).run(reservationId, existing.id);
      return { ...existing, reservationId };
    }
    return existing;
  }
  const id = newId("thr");
  const now = new Date().toISOString();
  await db
    .prepare(`INSERT INTO chat_threads (id, business_id, customer_id, reservation_id, last_message_at) VALUES (?, ?, ?, ?, ?)`)
    .run(id, businessId, customerId, reservationId ?? null, now);
  return db.prepare(`SELECT * FROM chat_threads WHERE id = ?`).get(id);
}

export async function getThreadById(id: string): Promise<ChatThread | undefined> {
  return db.prepare(`SELECT * FROM chat_threads WHERE id = ?`).get(id);
}

export type ThreadWithParty = ChatThread & {
  businessName: string;
  businessHeroColor: string;
  customerName: string;
  lastMessage: string | null;
};

export async function listThreadsByBusiness(businessId: string): Promise<ThreadWithParty[]> {
  return db
    .prepare(
      `SELECT t.*, b.name as business_name, b.hero_color as business_hero_color, c.name as customer_name,
        (SELECT content FROM chat_messages m WHERE m.thread_id = t.id ORDER BY m.created_at DESC LIMIT 1) as last_message
       FROM chat_threads t
       JOIN businesses b ON b.id = t.business_id
       JOIN customers c ON c.id = t.customer_id
       WHERE t.business_id = ?
       ORDER BY t.last_message_at DESC`
    )
    .all(businessId);
}

export async function listThreadsByCustomer(customerId: string): Promise<ThreadWithParty[]> {
  return db
    .prepare(
      `SELECT t.*, b.name as business_name, b.hero_color as business_hero_color, c.name as customer_name,
        (SELECT content FROM chat_messages m WHERE m.thread_id = t.id ORDER BY m.created_at DESC LIMIT 1) as last_message
       FROM chat_threads t
       JOIN businesses b ON b.id = t.business_id
       JOIN customers c ON c.id = t.customer_id
       WHERE t.customer_id = ?
       ORDER BY t.last_message_at DESC`
    )
    .all(customerId);
}

export async function listMessages(threadId: string): Promise<ChatMessage[]> {
  return db.prepare(`SELECT * FROM chat_messages WHERE thread_id = ? ORDER BY created_at ASC`).all(threadId);
}

export async function sendMessage(threadId: string, senderType: "CUSTOMER" | "BUSINESS", content: string): Promise<ChatMessage> {
  const id = newId("msg");
  const now = new Date().toISOString();
  await db
    .prepare(`INSERT INTO chat_messages (id, thread_id, sender_type, content, created_at) VALUES (?, ?, ?, ?, ?)`)
    .run(id, threadId, senderType, content, now);
  const unreadCol = senderType === "CUSTOMER" ? "business_unread" : "customer_unread";
  await db
    .prepare(`UPDATE chat_threads SET last_message_at = ?, ${unreadCol} = ${unreadCol} + 1 WHERE id = ?`)
    .run(now, threadId);
  return db.prepare(`SELECT * FROM chat_messages WHERE id = ?`).get(id);
}

export async function markThreadRead(threadId: string, role: "CUSTOMER" | "BUSINESS") {
  const col = role === "CUSTOMER" ? "customer_unread" : "business_unread";
  await db.prepare(`UPDATE chat_threads SET ${col} = 0 WHERE id = ?`).run(threadId);
}

export async function countUnreadThreads(businessOrCustomerId: string, role: "CUSTOMER" | "BUSINESS") {
  const col = role === "CUSTOMER" ? "customer_id" : "business_id";
  const unreadCol = role === "CUSTOMER" ? "customer_unread" : "business_unread";
  const row: { n: number } = await db
    .prepare(`SELECT COUNT(*) as n FROM chat_threads WHERE ${col} = ? AND ${unreadCol} > 0`)
    .get(businessOrCustomerId);
  return Number(row.n);
}

export async function oldestUnreadThreadMinutesAgo(businessId: string): Promise<number | null> {
  const row: { createdAt: string } | undefined = await db
    .prepare(
      `SELECT m.created_at as created_at FROM chat_threads t
       JOIN chat_messages m ON m.thread_id = t.id
       WHERE t.business_id = ? AND t.business_unread > 0
       ORDER BY m.created_at ASC LIMIT 1`
    )
    .get(businessId);
  if (!row) return null;
  return Math.max(0, Math.round((Date.now() - new Date(row.createdAt).getTime()) / 60000));
}

export type CustomerWithPets = Customer & { pets: Pet[]; reservationCount: number; lastVisit: string | null };

export async function listCustomersForBusiness(businessId: string): Promise<CustomerWithPets[]> {
  const customerIds: { customerId: string }[] = await db
    .prepare(
      `SELECT DISTINCT customer_id as customer_id FROM reservations WHERE business_id = ?
       UNION
       SELECT DISTINCT customer_id as customer_id FROM chat_threads WHERE business_id = ?`
    )
    .all(businessId, businessId);

  const result: CustomerWithPets[] = [];
  for (const { customerId } of customerIds) {
    const customer = (await getCustomerById(customerId))!;
    const pets = await listPetsByCustomer(customerId);
    const stats: { n: number; last: string | null } = await db
      .prepare(`SELECT COUNT(*) as n, MAX(scheduled_at) as last FROM reservations WHERE business_id = ? AND customer_id = ?`)
      .get(businessId, customerId);
    result.push({ ...customer, pets, reservationCount: Number(stats.n), lastVisit: stats.last });
  }
  return result.sort((a, b) => (b.lastVisit ?? "").localeCompare(a.lastVisit ?? ""));
}

// ---------- Dashboard ----------
export async function getBusinessDashboard(businessId: string) {
  const todayStr = kstDateKey(new Date());
  const all = await listReservationsByBusiness(businessId);
  const todays = all.filter((r) => kstDateKey(r.scheduledAt) === todayStr && r.status !== "CANCELED");
  const completedToday = todays.filter((r) => r.status === "COMPLETED");
  const remainingToday = todays.filter((r) => r.status !== "COMPLETED");
  const pending = all.filter((r) => r.status === "PENDING_APPROVAL");

  const stays = await listStaysByBusiness(businessId);
  const activeStays = stays.filter((s) => s.status === "CHECKED_IN");
  const checkInToday = stays.filter((s) => kstDateKey(s.checkIn) === todayStr).length;
  const checkOutToday = stays.filter((s) => kstDateKey(s.checkOut) === todayStr).length;

  const unreadThreads = await countUnreadThreads(businessId, "BUSINESS");
  const oldestUnreadMin = await oldestUnreadThreadMinutesAgo(businessId);

  const todayRevenue = todays.reduce((sum, r) => sum + r.totalPrice, 0);
  const pendingSettlement = all
    .filter((r) => r.status === "CONFIRMED" || r.status === "COMPLETED")
    .reduce((sum, r) => sum + r.totalPrice, 0);

  return {
    todayStr,
    groomingTotal: todays.length,
    groomingCompleted: completedToday.length,
    groomingRemaining: remainingToday.length,
    staysActive: activeStays.length,
    checkInToday,
    checkOutToday,
    pendingApprovalCount: pending.length,
    unreadThreadCount: unreadThreads,
    oldestUnreadMin,
    todayRevenue,
    pendingSettlement,
    todayTasks: [...remainingToday, ...pending].sort((a, b) => a.scheduledAt.localeCompare(b.scheduledAt)),
  };
}

// ---------- Platform (super admin) ----------
export type BusinessWithStats = Business & {
  todayReservationCount: number;
  pendingApprovalCount: number;
  todayRevenue: number;
};

export async function listBusinessesWithStats(): Promise<BusinessWithStats[]> {
  const businesses = await listAllBusinesses();
  const todayStr = kstDateKey(new Date());
  const result: BusinessWithStats[] = [];
  for (const b of businesses) {
    const reservations = await listReservationsByBusiness(b.id);
    const todays = reservations.filter((r) => kstDateKey(r.scheduledAt) === todayStr && r.status !== "CANCELED");
    const pending = reservations.filter((r) => r.status === "PENDING_APPROVAL");
    result.push({
      ...b,
      todayReservationCount: todays.length,
      pendingApprovalCount: pending.length,
      todayRevenue: todays.reduce((sum, r) => sum + r.totalPrice, 0),
    });
  }
  return result;
}

export async function getPlatformStats() {
  const businesses = await listBusinessesWithStats();
  return {
    totalBusinesses: businesses.length,
    activeBusinesses: businesses.filter((b) => b.status === "ACTIVE").length,
    suspendedBusinesses: businesses.filter((b) => b.status === "SUSPENDED").length,
    todayRevenueTotal: businesses.reduce((sum, b) => sum + b.todayRevenue, 0),
    todayReservationsTotal: businesses.reduce((sum, b) => sum + b.todayReservationCount, 0),
    pendingApprovalTotal: businesses.reduce((sum, b) => sum + b.pendingApprovalCount, 0),
  };
}

// ---------- Home banners (홈 롤링 배너 광고) ----------
export type BannerMediaType = "IMAGE" | "VIDEO" | "YOUTUBE";
export type HomeBanner = {
  id: string;
  title: string;
  subtitle: string;
  mediaType: BannerMediaType;
  mediaUrl: string;
  businessId: string | null;
  sortOrder: number;
  active: number;
  createdAt: string;
};
export type HomeBannerWithBusiness = HomeBanner & { businessName: string | null };

export async function listActiveBanners(): Promise<HomeBanner[]> {
  return db
    .prepare(
      `SELECT hb.* FROM home_banners hb
       LEFT JOIN businesses b ON b.id = hb.business_id
       WHERE hb.active = 1 AND (hb.business_id IS NULL OR b.status = 'ACTIVE')
       ORDER BY hb.sort_order ASC, hb.created_at ASC`
    )
    .all();
}

export async function listAllBanners(): Promise<HomeBannerWithBusiness[]> {
  return db
    .prepare(
      `SELECT hb.*, b.name AS business_name FROM home_banners hb
       LEFT JOIN businesses b ON b.id = hb.business_id
       ORDER BY hb.sort_order ASC, hb.created_at ASC`
    )
    .all();
}

export async function createBanner(data: {
  title: string;
  subtitle: string;
  mediaType: BannerMediaType;
  mediaUrl: string;
  businessId: string | null;
}): Promise<HomeBanner> {
  const id = newId("banner");
  const max = await db.prepare(`SELECT COALESCE(MAX(sort_order), -1) AS m FROM home_banners`).get();
  await db
    .prepare(
      `INSERT INTO home_banners (id, title, subtitle, media_type, media_url, business_id, sort_order, active, created_at)
       VALUES (@id, @title, @subtitle, @mediaType, @mediaUrl, @businessId, @sortOrder, 1, @createdAt)`
    )
    .run({ ...data, id, sortOrder: Number(max?.m ?? -1) + 1, createdAt: new Date().toISOString() });
  return db.prepare(`SELECT * FROM home_banners WHERE id = ?`).get(id);
}

export async function updateBanner(
  id: string,
  data: { title: string; subtitle: string; mediaType: BannerMediaType; mediaUrl: string; businessId: string | null }
): Promise<void> {
  await db
    .prepare(
      `UPDATE home_banners SET title = @title, subtitle = @subtitle, media_type = @mediaType, media_url = @mediaUrl, business_id = @businessId WHERE id = @id`
    )
    .run({ ...data, id });
}

export async function setBannerActive(id: string, active: boolean): Promise<void> {
  await db.prepare(`UPDATE home_banners SET active = ? WHERE id = ?`).run(active ? 1 : 0, id);
}

export async function moveBanner(id: string, direction: "up" | "down"): Promise<void> {
  await withTransaction(async (tx) => {
    const all: { id: string }[] = await tx.prepare(`SELECT id FROM home_banners ORDER BY sort_order ASC, created_at ASC`).all();
    const idx = all.findIndex((b) => b.id === id);
    const swap = direction === "up" ? idx - 1 : idx + 1;
    if (idx < 0 || swap < 0 || swap >= all.length) return;
    [all[idx], all[swap]] = [all[swap], all[idx]];
    for (const [i, b] of all.entries()) {
      await tx.prepare(`UPDATE home_banners SET sort_order = ? WHERE id = ?`).run(i, b.id);
    }
  });
}

export async function deleteBanner(id: string): Promise<void> {
  await db.prepare(`DELETE FROM home_banners WHERE id = ?`).run(id);
}
