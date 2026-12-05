"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { Business } from "@/lib/queries";

function useSubmit(url: string, method: "POST" | "DELETE" | "PATCH" = "POST") {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function run(body?: unknown) {
    setLoading(true);
    setError("");
    let res: Response;
    try {
      res = await fetch(url, {
        method,
        headers: body ? { "Content-Type": "application/json" } : undefined,
        body: body ? JSON.stringify(body) : undefined,
      });
    } catch {
      setLoading(false);
      setError("네트워크 오류가 발생했습니다. 다시 시도해주세요.");
      return false;
    }
    setLoading(false);
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error ?? "요청에 실패했습니다.");
      return false;
    }
    router.refresh();
    return true;
  }

  return { run, loading, error, setError };
}

const inputClass = "h-10 rounded-xl border border-ink-100 px-3 text-[14px] outline-none focus:border-ink-400 bg-ink-50";
const btnClass = "h-10 px-4 rounded-xl bg-ink-900 text-white text-sm font-bold disabled:opacity-50 shrink-0";

export function DeleteItemButton({ url, label = "삭제", confirmMessage }: { url: string; label?: string; confirmMessage?: string }) {
  const { run, loading } = useSubmit(url, "DELETE");
  return (
    <button
      onClick={() => {
        if (confirmMessage && !window.confirm(confirmMessage)) return;
        run();
      }}
      disabled={loading}
      className="px-2.5 py-1 rounded-lg text-[12px] font-bold bg-ink-100 text-ink-500 hover:bg-ink-200 disabled:opacity-50"
    >
      {label}
    </button>
  );
}

export function AddStaffForm({ businessId }: { businessId: string }) {
  const [name, setName] = useState("");
  const { run, loading, error } = useSubmit(`/api/owner/businesses/${businessId}/staff`);
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex gap-2">
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="담당자 이름" className={`${inputClass} flex-1 min-w-0`} />
        <button
          onClick={async () => {
            if (!name.trim()) return;
            if (await run({ name })) setName("");
          }}
          disabled={loading}
          className={btnClass}
        >
          추가
        </button>
      </div>
      {error && <p className="text-xs text-brand-600">{error}</p>}
    </div>
  );
}

export function AddMenuForm({ businessId }: { businessId: string }) {
  const [form, setForm] = useState({ name: "", price: "", durationMin: "60", description: "" });
  const { run, loading, error } = useSubmit(`/api/owner/businesses/${businessId}/menus`);
  return (
    <div className="flex flex-col gap-2 rounded-xl border border-dashed border-ink-200 p-3">
      <div className="grid grid-cols-3 gap-2">
        <input
          value={form.name}
          onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
          placeholder="메뉴명 (예: 목욕)"
          className={inputClass}
        />
        <input
          value={form.price}
          onChange={(e) => setForm((f) => ({ ...f, price: e.target.value }))}
          placeholder="가격"
          type="number"
          className={inputClass}
        />
        <input
          value={form.durationMin}
          onChange={(e) => setForm((f) => ({ ...f, durationMin: e.target.value }))}
          placeholder="소요시간(분)"
          type="number"
          className={inputClass}
        />
      </div>
      <input
        value={form.description}
        onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
        placeholder="설명 (선택)"
        className={inputClass}
      />
      <button
        onClick={async () => {
          if (!form.name.trim() || !form.price) return;
          const ok = await run({ ...form, price: Number(form.price), durationMin: Number(form.durationMin) });
          if (ok) setForm({ name: "", price: "", durationMin: "60", description: "" });
        }}
        disabled={loading}
        className={`${btnClass} self-start`}
      >
        메뉴 추가
      </button>
      {error && <p className="text-xs text-brand-600">{error}</p>}
    </div>
  );
}

export function AddOptionForm({ businessId }: { businessId: string }) {
  const [name, setName] = useState("");
  const [price, setPrice] = useState("");
  const { run, loading, error } = useSubmit(`/api/owner/businesses/${businessId}/options`);
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex gap-2">
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="옵션명 (예: 스파)" className={`${inputClass} flex-1 min-w-0`} />
        <input value={price} onChange={(e) => setPrice(e.target.value)} placeholder="추가금액" type="number" className={`${inputClass} w-24 md:w-32 min-w-0`} />
        <button
          onClick={async () => {
            if (!name.trim() || !price) return;
            if (await run({ name, price: Number(price) })) {
              setName("");
              setPrice("");
            }
          }}
          disabled={loading}
          className={btnClass}
        >
          추가
        </button>
      </div>
      {error && <p className="text-xs text-brand-600">{error}</p>}
    </div>
  );
}

export function AddNoticeForm({ businessId }: { businessId: string }) {
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const { run, loading, error } = useSubmit(`/api/owner/businesses/${businessId}/notices`);
  return (
    <div className="flex flex-col gap-2 rounded-xl border border-dashed border-ink-200 p-3">
      <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="공지 제목" className={inputClass} />
      <textarea
        value={body}
        onChange={(e) => setBody(e.target.value)}
        placeholder="공지 내용"
        rows={2}
        className="rounded-xl border border-ink-100 p-3 text-[14px] outline-none focus:border-ink-400 bg-ink-50 resize-none"
      />
      <button
        onClick={async () => {
          if (!title.trim() || !body.trim()) return;
          const ok = await run({ title, body });
          if (ok) {
            setTitle("");
            setBody("");
          }
        }}
        disabled={loading}
        className={`${btnClass} self-start`}
      >
        공지 등록
      </button>
      {error && <p className="text-xs text-brand-600">{error}</p>}
    </div>
  );
}

export function AddImageForm({ businessId }: { businessId: string }) {
  const [url, setUrl] = useState("");
  const { run, loading, error } = useSubmit(`/api/owner/businesses/${businessId}/images`);
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex gap-2">
        <input
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          placeholder="이미지 URL (https://...)"
          className={`${inputClass} flex-1 min-w-0`}
        />
        <button
          onClick={async () => {
            if (!url.trim()) return;
            if (await run({ url })) setUrl("");
          }}
          disabled={loading}
          className={btnClass}
        >
          추가
        </button>
      </div>
      {error && <p className="text-xs text-brand-600">{error}</p>}
      <p className="text-xs text-ink-400">파일 업로드는 아직 지원하지 않아요. 외부에 호스팅된 이미지 링크를 붙여넣어주세요.</p>
    </div>
  );
}

export function AddReviewForm({ businessId }: { businessId: string }) {
  const [form, setForm] = useState({ authorName: "", rating: "5", content: "" });
  const { run, loading, error } = useSubmit(`/api/owner/businesses/${businessId}/reviews`);
  return (
    <div className="flex flex-col gap-2 rounded-xl border border-dashed border-ink-200 p-3">
      <div className="grid grid-cols-2 gap-2">
        <input
          value={form.authorName}
          onChange={(e) => setForm((f) => ({ ...f, authorName: e.target.value }))}
          placeholder="작성자 이름"
          className={inputClass}
        />
        <select
          value={form.rating}
          onChange={(e) => setForm((f) => ({ ...f, rating: e.target.value }))}
          className={inputClass}
        >
          {[5, 4, 3, 2, 1].map((n) => (
            <option key={n} value={n}>
              ★ {n}점
            </option>
          ))}
        </select>
      </div>
      <textarea
        value={form.content}
        onChange={(e) => setForm((f) => ({ ...f, content: e.target.value }))}
        placeholder="리뷰 내용"
        rows={2}
        className="rounded-xl border border-ink-100 p-3 text-[14px] outline-none focus:border-ink-400 bg-ink-50 resize-none"
      />
      <button
        onClick={async () => {
          if (!form.authorName.trim() || !form.content.trim()) return;
          const ok = await run({ ...form, rating: Number(form.rating) });
          if (ok) setForm({ authorName: "", rating: "5", content: "" });
        }}
        disabled={loading}
        className={`${btnClass} self-start`}
      >
        리뷰 등록
      </button>
      {error && <p className="text-xs text-brand-600">{error}</p>}
    </div>
  );
}

export function BusinessSettingsForm({ business }: { business: Business }) {
  const [form, setForm] = useState({
    description: business.description,
    phone: business.phone,
    address: business.address,
    openTime: business.openTime,
    closeTime: business.closeTime,
    depositPrice: String(business.depositPrice),
  });
  const { run, loading, error } = useSubmit(`/api/owner/businesses/${business.id}`, "PATCH");

  async function save() {
    await run({ ...form, depositPrice: Number(form.depositPrice) });
  }

  return (
    <div className="flex flex-col gap-3 bg-white rounded-2xl border border-ink-100 p-5">
      <div className="flex flex-col gap-1.5">
        <label className="text-xs font-bold text-ink-500">소개</label>
        <textarea
          value={form.description}
          onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
          rows={3}
          className="rounded-xl border border-ink-100 p-3 text-[14px] outline-none focus:border-ink-400 bg-ink-50 resize-none"
        />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div className="flex flex-col gap-1.5">
          <label className="text-xs font-bold text-ink-500">전화번호</label>
          <input value={form.phone} onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))} className={inputClass} />
        </div>
        <div className="flex flex-col gap-1.5">
          <label className="text-xs font-bold text-ink-500">주소</label>
          <input value={form.address} onChange={(e) => setForm((f) => ({ ...f, address: e.target.value }))} className={inputClass} />
        </div>
        <div className="flex flex-col gap-1.5">
          <label className="text-xs font-bold text-ink-500">영업 시작</label>
          <input type="time" value={form.openTime} onChange={(e) => setForm((f) => ({ ...f, openTime: e.target.value }))} className={inputClass} />
        </div>
        <div className="flex flex-col gap-1.5">
          <label className="text-xs font-bold text-ink-500">영업 종료</label>
          <input type="time" value={form.closeTime} onChange={(e) => setForm((f) => ({ ...f, closeTime: e.target.value }))} className={inputClass} />
        </div>
        <div className="flex flex-col gap-1.5">
          <label className="text-xs font-bold text-ink-500">예약금</label>
          <input
            type="number"
            value={form.depositPrice}
            onChange={(e) => setForm((f) => ({ ...f, depositPrice: e.target.value }))}
            className={inputClass}
          />
        </div>
      </div>
      <button onClick={save} disabled={loading} className={`${btnClass} self-start`}>
        {loading ? "저장 중..." : "저장하기"}
      </button>
      {error && <p className="text-xs text-brand-600">{error}</p>}
    </div>
  );
}

type EditField = {
  key: string;
  label: string;
  value: string | number;
  type?: "text" | "number" | "textarea";
};

/** 목록의 한 항목: 평소엔 내용 + [수정][삭제], 수정 누르면 그 자리에서 고칠 수 있는 폼으로 바뀐다. */
export function EditableItem({
  patchUrl,
  deleteUrl,
  deleteConfirm,
  fields,
  children,
}: {
  patchUrl: string;
  deleteUrl: string;
  deleteConfirm: string;
  fields: EditField[];
  children: React.ReactNode;
}) {
  const initial = Object.fromEntries(fields.map((f) => [f.key, String(f.value ?? "")]));
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState<Record<string, string>>(initial);
  const { run, loading, error, setError } = useSubmit(patchUrl, "PATCH");

  if (!editing) {
    return (
      <div className="flex items-start justify-between gap-3 px-4 py-3">
        <div className="min-w-0 flex-1">{children}</div>
        <div className="flex items-center gap-1.5 shrink-0">
          <button
            onClick={() => {
              setForm(initial);
              setError("");
              setEditing(true);
            }}
            className="px-2.5 py-1 rounded-lg text-[12px] font-bold bg-ink-900 text-white"
          >
            수정
          </button>
          <DeleteItemButton url={deleteUrl} confirmMessage={deleteConfirm} />
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-2 px-4 py-3 bg-ink-50/60">
      {fields.map((f) => (
        <label key={f.key} className="flex flex-col gap-1">
          <span className="text-[11px] font-bold text-ink-400">{f.label}</span>
          {f.type === "textarea" ? (
            <textarea
              value={form[f.key]}
              onChange={(e) => setForm((v) => ({ ...v, [f.key]: e.target.value }))}
              rows={3}
              className="rounded-xl border border-ink-100 px-3 py-2 text-[14px] outline-none focus:border-ink-400 bg-white resize-none"
            />
          ) : (
            <input
              value={form[f.key]}
              type={f.type === "number" ? "number" : "text"}
              onChange={(e) => setForm((v) => ({ ...v, [f.key]: e.target.value }))}
              className={`${inputClass} bg-white min-w-0`}
            />
          )}
        </label>
      ))}
      {error && <p className="text-xs text-brand-600">{error}</p>}
      <div className="flex gap-2">
        <button
          onClick={async () => {
            const body: Record<string, string | number> = {};
            for (const f of fields) body[f.key] = f.type === "number" ? Number(form[f.key]) : form[f.key];
            if (await run(body)) setEditing(false);
          }}
          disabled={loading}
          className={btnClass}
        >
          {loading ? "저장 중..." : "저장"}
        </button>
        <button onClick={() => setEditing(false)} className="h-10 px-4 rounded-xl text-sm font-bold text-ink-500 bg-white border border-ink-100">
          취소
        </button>
      </div>
    </div>
  );
}
