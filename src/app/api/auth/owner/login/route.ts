import { NextResponse } from "next/server";
import { getPlatformAdminByEmail } from "@/lib/queries";
import { verifyPassword, signSession, setSuperAdminSessionCookie } from "@/lib/auth";

export async function POST(request: Request) {
  const { email, password } = await request.json();
  const admin = await getPlatformAdminByEmail(email);
  if (!admin || !(await verifyPassword(password, admin.passwordHash))) {
    return NextResponse.json({ error: "이메일 또는 비밀번호가 올바르지 않습니다." }, { status: 401 });
  }
  const token = await signSession({ sub: admin.id, role: "SUPER_ADMIN" });
  await setSuperAdminSessionCookie(token);
  return NextResponse.json({ ok: true });
}
