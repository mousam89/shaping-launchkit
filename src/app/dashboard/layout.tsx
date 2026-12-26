import DashboardNav from "@/components/DashboardNav";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="workspace">
      <DashboardNav />
      <main className="main">{children}</main>
    </div>
  );
}
