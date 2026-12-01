import { redirect } from "next/navigation";
import { getAdminSession } from "@/lib/auth";
import { AdminShell } from "@/components/admin/shell";
import { ToastProvider } from "@/components/admin/ui";

export const dynamic = "force-dynamic";

export default async function AdminPanelLayout({ children }: { children: React.ReactNode }) {
  const session = await getAdminSession();
  if (!session) redirect("/admin/login");
  return (
    <ToastProvider>
      <AdminShell admin={{ name: session.name, email: session.email, role: session.role }} permissions={session.permissions}>
        {children}
      </AdminShell>
    </ToastProvider>
  );
}
