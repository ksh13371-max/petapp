import { redirect } from "next/navigation";
import { getSuperAdminSession } from "@/lib/auth";
import { OwnerSidebar } from "@/components/OwnerSidebar";

export default async function OwnerDashboardLayout({ children }: LayoutProps<"/owner">) {
  const session = await getSuperAdminSession();
  if (!session) redirect("/owner/login");

  return (
    <div className="min-h-dvh md:flex bg-ink-50">
      <OwnerSidebar />
      <main className="flex-1 min-w-0 pb-24 md:pb-0">{children}</main>
    </div>
  );
}
