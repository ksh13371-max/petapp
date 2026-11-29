"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function OwnerLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    const res = await fetch("/api/auth/owner/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
    setLoading(false);
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      setError(data.error ?? "로그인에 실패했습니다.");
      return;
    }
    router.push("/owner");
    router.refresh();
  }

  return (
    <div className="min-h-dvh bg-ink-900 flex items-center justify-center px-6">
      <div className="w-full max-w-sm bg-ink-900 border border-white/10 rounded-3xl p-8">
        <div className="w-11 h-11 rounded-2xl bg-white flex items-center justify-center mb-5">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="#16151c">
            <circle cx="5.5" cy="9" r="2.3" />
            <circle cx="10.5" cy="5.5" r="2.3" />
            <circle cx="15.5" cy="5.5" r="2.3" />
            <circle cx="19" cy="10.5" r="2.1" />
            <path d="M12 11.2c-3 0-6.2 2.3-6.2 5.3 0 1.9 1.6 3.3 3.6 3.3 1.1 0 1.8-.4 2.6-.4s1.5.4 2.6.4c2 0 3.6-1.4 3.6-3.3 0-3-3.2-5.3-6.2-5.3z" />
          </svg>
        </div>
        <h1 className="text-xl font-extrabold text-white">최고관리자</h1>
        <p className="text-white/50 mt-1 mb-7 text-sm">해피독 플랫폼 전체 관리</p>

        <form onSubmit={submit} className="flex flex-col gap-3">
          <input
            type="email"
            required
            placeholder="이메일"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="h-12 rounded-xl border border-white/10 px-4 text-[15px] outline-none focus:border-white/30 bg-white/5 text-white placeholder:text-white/30"
          />
          <input
            type="password"
            required
            placeholder="비밀번호"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="h-12 rounded-xl border border-white/10 px-4 text-[15px] outline-none focus:border-white/30 bg-white/5 text-white placeholder:text-white/30"
          />
          {error && <p className="text-brand-400 text-sm px-1">{error}</p>}
          <button
            type="submit"
            disabled={loading}
            className="mt-2 h-12 rounded-xl bg-white text-ink-900 font-bold active:scale-[0.99] transition disabled:opacity-60"
          >
            {loading ? "로그인 중..." : "로그인"}
          </button>
        </form>
      </div>
    </div>
  );
}
