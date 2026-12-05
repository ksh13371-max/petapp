import Link from "next/link";
import { notFound } from "next/navigation";
import {
  getBusinessById,
  listStaffByBusiness,
  listServicesByBusiness,
  listOptionsByBusiness,
  listNoticesByBusiness,
  listImagesByBusiness,
  listReviewsByBusiness,
} from "@/lib/queries";
import { categoryLabel, parseCategories } from "@/lib/categories";
import { won } from "@/lib/format";
import { PawAvatar } from "@/components/Avatar";
import {
  DeleteItemButton,
  EditableItem,
  AddStaffForm,
  AddMenuForm,
  AddOptionForm,
  AddNoticeForm,
  AddImageForm,
  AddReviewForm,
  BusinessSettingsForm,
} from "@/components/OwnerBusinessManage";

const tabs = [
  { key: "info", label: "기본정보" },
  { key: "staff", label: "스태프" },
  { key: "menu", label: "메뉴" },
  { key: "images", label: "이미지" },
  { key: "notices", label: "공지" },
  { key: "reviews", label: "리뷰" },
];

export default async function OwnerBusinessDetailPage({ params, searchParams }: PageProps<"/owner/businesses/[id]">) {
  const { id } = await params;
  const { tab } = await searchParams;
  const activeTab = typeof tab === "string" ? tab : "info";

  const business = await getBusinessById(id);
  if (!business) notFound();

  return (
    <div className="max-w-4xl mx-auto px-4 py-5 md:px-8 md:py-8">
      <div className="flex items-center gap-3 mb-2">
        <Link href="/owner/businesses" className="w-9 h-9 flex items-center justify-center rounded-full hover:bg-ink-50 text-ink-500">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
            <path d="M15 5 8 12l7 7" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </Link>
        <PawAvatar color={business.heroColor} size={36} />
        <div>
          <h1 className="text-xl font-extrabold leading-tight">{business.name}</h1>
          <p className="text-xs text-ink-400">
            {business.district} · {parseCategories(business.categories).map(categoryLabel).join(", ")}
          </p>
        </div>
      </div>

      <div className="flex gap-5 border-b border-ink-100 mt-6 mb-6 overflow-x-auto no-scrollbar">
        {tabs.map((t) => (
          <Link
            key={t.key}
            href={`/owner/businesses/${id}?tab=${t.key}`}
            className={`pb-3 text-sm font-bold whitespace-nowrap border-b-2 ${
              activeTab === t.key ? "border-ink-900 text-ink-900" : "border-transparent text-ink-400"
            }`}
          >
            {t.label}
          </Link>
        ))}
      </div>

      {activeTab === "info" && <BusinessSettingsForm business={business} />}

      {activeTab === "staff" && (
        <StaffTab businessId={id} />
      )}

      {activeTab === "menu" && <MenuTab businessId={id} />}

      {activeTab === "images" && <ImagesTab businessId={id} />}

      {activeTab === "notices" && <NoticesTab businessId={id} />}

      {activeTab === "reviews" && <ReviewsTab businessId={id} />}
    </div>
  );
}

async function StaffTab({ businessId }: { businessId: string }) {
  const staff = await listStaffByBusiness(businessId);
  return (
    <div className="flex flex-col gap-4">
      <AddStaffForm businessId={businessId} />
      <div className="rounded-2xl border border-ink-100 bg-white divide-y divide-ink-50 overflow-hidden">
        {staff.length === 0 && <p className="p-6 text-center text-ink-400 text-sm">등록된 스태프가 없어요.</p>}
        {staff.map((s) => (
          <EditableItem
            key={s.id}
            patchUrl={`/api/owner/businesses/${businessId}/staff/${s.id}`}
            deleteUrl={`/api/owner/businesses/${businessId}/staff/${s.id}`}
            deleteConfirm="이 스태프를 삭제할까요?"
            fields={[{ key: "name", label: "이름", value: s.name }]}
          >
            <span className="font-bold text-sm">{s.name}</span>
          </EditableItem>
        ))}
      </div>
    </div>
  );
}

async function MenuTab({ businessId }: { businessId: string }) {
  const [menus, options] = await Promise.all([listServicesByBusiness(businessId), listOptionsByBusiness(businessId)]);
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3">
        <h2 className="font-extrabold">미용 메뉴</h2>
        <AddMenuForm businessId={businessId} />
        <div className="rounded-2xl border border-ink-100 bg-white divide-y divide-ink-50 overflow-hidden">
          {menus.length === 0 && <p className="p-6 text-center text-ink-400 text-sm">등록된 메뉴가 없어요.</p>}
          {menus.map((m) => (
            <EditableItem
              key={m.id}
              patchUrl={`/api/owner/businesses/${businessId}/menus/${m.id}`}
              deleteUrl={`/api/owner/businesses/${businessId}/menus/${m.id}`}
              deleteConfirm="이 메뉴를 삭제할까요?"
              fields={[
                { key: "name", label: "메뉴명", value: m.name },
                { key: "price", label: "가격(원)", value: m.price, type: "number" },
                { key: "durationMin", label: "소요시간(분)", value: m.durationMin, type: "number" },
                { key: "description", label: "설명", value: m.description },
              ]}
            >
              <p className="font-bold text-sm">
                {m.name} <span className="ml-1 text-ink-700">{won(m.price)}</span>
              </p>
              <p className="text-xs text-ink-400">
                {m.durationMin}분{m.description ? ` · ${m.description}` : ""}
              </p>
            </EditableItem>
          ))}
        </div>
      </div>

      <div className="flex flex-col gap-3">
        <h2 className="font-extrabold">추가 옵션</h2>
        <AddOptionForm businessId={businessId} />
        <div className="rounded-2xl border border-ink-100 bg-white divide-y divide-ink-50 overflow-hidden">
          {options.length === 0 && <p className="p-6 text-center text-ink-400 text-sm">등록된 옵션이 없어요.</p>}
          {options.map((o) => (
            <EditableItem
              key={o.id}
              patchUrl={`/api/owner/businesses/${businessId}/options/${o.id}`}
              deleteUrl={`/api/owner/businesses/${businessId}/options/${o.id}`}
              deleteConfirm="이 옵션을 삭제할까요?"
              fields={[
                { key: "name", label: "옵션명", value: o.name },
                { key: "price", label: "추가금액(원)", value: o.price, type: "number" },
              ]}
            >
              <p className="font-bold text-sm">
                {o.name} <span className="ml-1 text-ink-700">+{won(o.price)}</span>
              </p>
            </EditableItem>
          ))}
        </div>
      </div>
    </div>
  );
}

async function ImagesTab({ businessId }: { businessId: string }) {
  const images = await listImagesByBusiness(businessId);
  return (
    <div className="flex flex-col gap-4">
      <AddImageForm businessId={businessId} />
      <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
        {images.length === 0 && <p className="col-span-2 md:col-span-3 py-8 text-center text-ink-400 text-sm">등록된 이미지가 없어요.</p>}
        {images.map((img) => (
          <div key={img.id} className="relative rounded-xl overflow-hidden border border-ink-100 aspect-square bg-ink-50">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={img.url} alt="" className="w-full h-full object-cover" />
            <div className="absolute top-1.5 right-1.5">
              <DeleteItemButton url={`/api/owner/businesses/${businessId}/images/${img.id}`} confirmMessage="이 이미지를 삭제할까요?" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

async function NoticesTab({ businessId }: { businessId: string }) {
  const notices = await listNoticesByBusiness(businessId);
  return (
    <div className="flex flex-col gap-4">
      <AddNoticeForm businessId={businessId} />
      <div className="flex flex-col gap-2">
        {notices.length === 0 && <p className="py-6 text-center text-ink-400 text-sm">등록된 공지가 없어요.</p>}
        {notices.map((n) => (
          <div key={n.id} className="rounded-2xl border border-ink-100 bg-white overflow-hidden">
            <EditableItem
              patchUrl={`/api/owner/businesses/${businessId}/notices/${n.id}`}
              deleteUrl={`/api/owner/businesses/${businessId}/notices/${n.id}`}
              deleteConfirm="이 공지를 삭제할까요?"
              fields={[
                { key: "title", label: "제목", value: n.title },
                { key: "body", label: "내용", value: n.body, type: "textarea" },
              ]}
            >
              <p className="font-bold text-sm">{n.title}</p>
              <p className="text-sm text-ink-500 mt-1 leading-relaxed whitespace-pre-line">{n.body}</p>
            </EditableItem>
          </div>
        ))}
      </div>
    </div>
  );
}

async function ReviewsTab({ businessId }: { businessId: string }) {
  const reviews = await listReviewsByBusiness(businessId);
  return (
    <div className="flex flex-col gap-4">
      <AddReviewForm businessId={businessId} />
      <div className="flex flex-col gap-2">
        {reviews.length === 0 && <p className="py-6 text-center text-ink-400 text-sm">등록된 리뷰가 없어요.</p>}
        {reviews.map((r) => (
          <div key={r.id} className="rounded-2xl border border-ink-100 bg-white p-4 flex items-start justify-between gap-3">
            <div>
              <p className="font-bold text-sm">
                {r.authorName} <span className="text-amber-500">{"★".repeat(r.rating)}</span>
              </p>
              <p className="text-sm text-ink-500 mt-1 leading-relaxed">{r.content}</p>
            </div>
            <DeleteItemButton url={`/api/owner/businesses/${businessId}/reviews/${r.id}`} confirmMessage="이 리뷰를 삭제할까요?" />
          </div>
        ))}
      </div>
    </div>
  );
}
