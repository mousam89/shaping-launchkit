import Brand from "@/components/Brand";
import Link from "next/link";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="workspace">
      <aside className="side">
        <Brand />
        <small>BUSINESS WORKSPACE</small>
        <nav>
          <Link href="/dashboard">Overview</Link>
          <Link href="/dashboard/products">Products</Link>
          <Link href="/dashboard/customers">Customers</Link>
          <Link href="/dashboard/orders">Orders</Link>
        </nav>
      </aside>
      <main className="main">{children}</main>
    </div>
  );
}
