import { NextResponse } from "next/server";
import { getSuperAdminSession } from "@/lib/auth";
import { getBusinessByEmail, createBusiness } from "@/lib/queries";
import { hashPassword } from "@/lib/auth";

export async function POST(request: Request) {
  const session = await getSuperAdminSession();
  if (!session) return NextResponse.json({ error: "권한이 없습니다." }, { status: 403 });

  const body = await request.json();
  const { name, email, password, district, address, phone, description, categories, heroColor, openTime, closeTime } = body as {
    name: string;
    email: string;
    password: string;
    district?: string;
    address?: string;
    phone?: string;
    description?: string;
    categories?: string;
    heroColor?: string;
    openTime?: string;
    closeTime?: string;
  };

  if (!name || !email || !password) {
    return NextResponse.json({ error: "필수 정보를 입력해주세요." }, { status: 400 });
  }
  if (await getBusinessByEmail(email)) {
    return NextResponse.json({ error: "이미 등록된 이메일입니다." }, { status: 409 });
  }

  const passwordHash = await hashPassword(password);
  const business = await createBusiness({
    name,
    email,
    passwordHash,
    district: district || "강남구 역삼동",
    address: address || "",
    phone: phone || "",
    description: description || "",
    heroColor: heroColor || "#f3cfa8",
    categories: categories || "GROOMING",
    openTime: openTime || "10:00",
    closeTime: closeTime || "19:00",
    rating: 5.0,
    reviewCount: 0,
    status: "ACTIVE",
  });

  return NextResponse.json({ business });
}
