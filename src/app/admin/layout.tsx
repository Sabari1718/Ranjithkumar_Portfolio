import type { Metadata } from "next";
import { Toaster } from "sonner";
import { AdminCursor } from "@/components/admin/AdminCursor";
import "./admin.css";

export const metadata: Metadata = { title: { default: "Admin studio", template: "%s — Admin studio" }, robots: { index: false, follow: false } };

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="ad">
      {children}
      <Toaster theme="dark" position="top-center" closeButton toastOptions={{ style: { background: "#1c2127", border: "1px solid #2a3038", color: "#eceff3" } }} />
      <AdminCursor />
    </div>
  );
}
