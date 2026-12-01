"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { CATEGORIES, type CategoryCode } from "@/lib/categories";
import { REGIONS, SIDO_LIST } from "@/lib/regions";

const colorPalette = ["#f3cfa8", "#cfe0f3", "#e4d4f4", "#f9dede", "#ded9c7", "#cdeedd"];

export default function NewBusinessPage() {
  const router = useRouter();
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    address: "",
    phone: "",
    description: "",
    openTime: "10:00",
    closeTime: "19:00",
  });
  const [sido, setSido] = useState(SIDO_LIST[0]);
  const [gugun, setGugun] = useState(REGIONS[SIDO_LIST[0]][0]);
  const [categories, setCategories] = useState<CategoryCode[]>(["GROOMING"]);
  const [heroColor, setHeroColor] = useState(colorPalette[0]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const inputClass = "h-11 rounded-xl border border-ink-100 px-3.5 text-[14px] outline-none focus:border-ink-400 bg-ink-50";

  function update(key: keyof typeof form) {
    return (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) =>
      setForm((f) => ({ ...f, [key]: e.target.value }));
  }

  function toggleCategory(code: CategoryCode) {
    setCategories((prev) => (prev.includes(code) ? prev.filter((c) => c !== code) : [...prev, code]));
  }

  function changeSido(e: React.ChangeEvent<HTMLSelectElement>) {
    const next = e.target.value;
    setSido(next);
    setGugun(REGIONS[next][0]);
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (categories.length === 0) {
      setError("카테고리를 하나 이상 선택해주세요.");
      return;
    }
    setLoading(true);
    setError("");
    const res = await fetch("/api/owner/businesses", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...form, district: `${sido} ${gugun}`, categories: categories.join(","), heroColor }),
    });
    setLoading(false);
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error ?? "등록에 실패했습니다.");
      return;
    }
    router.push("/owner/businesses");
    router.refresh();
  }

  return (
    <div className="max-w-2xl mx-auto px-4 py-5 md:px-8 md:py-8">
      <div className="flex items-center gap-3 mb-6">
        <Link href="/owner/businesses" className="w-9 h-9 flex items-center justify-center rounded-full hover:bg-ink-50 text-ink-500">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
            <path d="M15 5 8 12l7 7" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </Link>
        <h1 className="text-[22px] font-extrabold">새 업체 등록</h1>
      </div>

      <form onSubmit={submit} className="flex flex-col gap-4 bg-white rounded-2xl border border-ink-100 p-6">
        <div className="grid grid-cols-2 gap-3">
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-bold text-ink-500">업체명 *</label>
            <input required value={form.name} onChange={update("name")} className={inputClass} placeholder="해피독 미용실" />
          </div>
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-bold text-ink-500">전화번호</label>
            <input value={form.phone} onChange={update("phone")} className={inputClass} placeholder="02-1234-5678" />
          </div>
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-bold text-ink-500">로그인 이메일 *</label>
            <input required type="email" value={form.email} onChange={update("email")} className={inputClass} placeholder="owner@shop.com" />
          </div>
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-bold text-ink-500">초기 비밀번호 *</label>
            <input required type="text" value={form.password} onChange={update("password")} className={inputClass} placeholder="최소 6자" />
          </div>
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-bold text-ink-500">시/도</label>
            <select value={sido} onChange={changeSido} className={inputClass}>
              {SIDO_LIST.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-bold text-ink-500">시/군/구</label>
            <select value={gugun} onChange={(e) => setGugun(e.target.value)} className={inputClass}>
              {REGIONS[sido].map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>
          </div>
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-bold text-ink-500">주소</label>
            <input value={form.address} onChange={update("address")} className={inputClass} placeholder="상세 주소" />
          </div>
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-bold text-ink-500">영업 시작</label>
            <input type="time" value={form.openTime} onChange={update("openTime")} className={inputClass} />
          </div>
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-bold text-ink-500">영업 종료</label>
            <input type="time" value={form.closeTime} onChange={update("closeTime")} className={inputClass} />
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          <label className="text-xs font-bold text-ink-500">소개</label>
          <textarea
            value={form.description}
            onChange={update("description")}
            rows={3}
            className="rounded-xl border border-ink-100 p-3 text-[14px] outline-none focus:border-ink-400 bg-ink-50 resize-none"
            placeholder="업체 소개를 입력해주세요"
          />
        </div>

        <div className="flex flex-col gap-1.5">
          <label className="text-xs font-bold text-ink-500">카테고리 *</label>
          <div className="flex gap-2 flex-wrap">
            {CATEGORIES.map((c) => {
              const active = categories.includes(c.code);
              return (
                <button
                  key={c.code}
                  type="button"
                  onClick={() => toggleCategory(c.code)}
                  className={`px-3.5 py-2 rounded-full text-sm font-bold border transition ${
                    active ? "border-ink-900 bg-ink-900 text-white" : "border-ink-200 text-ink-600"
                  }`}
                >
                  {c.emoji} {c.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          <label className="text-xs font-bold text-ink-500">카드 색상</label>
          <div className="flex gap-2">
            {colorPalette.map((color) => (
              <button
                key={color}
                type="button"
                onClick={() => setHeroColor(color)}
                className={`w-9 h-9 rounded-full border-2 ${heroColor === color ? "border-ink-900" : "border-transparent"}`}
                style={{ background: color }}
              />
            ))}
          </div>
        </div>

        {error && <p className="text-brand-600 text-sm">{error}</p>}

        <button
          type="submit"
          disabled={loading}
          className="h-12 rounded-xl bg-ink-900 text-white font-bold disabled:opacity-60 mt-2"
        >
          {loading ? "등록 중..." : "업체 등록하기"}
        </button>
      </form>
    </div>
  );
}
