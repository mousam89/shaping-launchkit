import Link from 'next/link';
import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

export default async function Dashboard() {
  const supabase = await createClient();

  if (!supabase) {
    return (
      <div className="section">
        <div className="notice">
          Supabase is not configured. Add your project URL and anon key to the Vercel environment variables.
        </div>
      </div>
    );
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect('/login');

  const { data: profile } = await supabase
    .from('profiles')
    .select('role,business_id')
    .eq('id', user.id)
    .maybeSingle();

  const businessId = profile?.business_id;

  let products = 0;
  let customers = 0;
  let orders = 0;

  if (businessId) {
    const [p, c, o] = await Promise.all([
      supabase.from('products').select('id', { count: 'exact', head: true }).eq('business_id', businessId),
      supabase.from('customers').select('id', { count: 'exact', head: true }).eq('business_id', businessId),
      supabase.from('orders').select('id', { count: 'exact', head: true }).eq('business_id', businessId),
    ]);

    products = p.count ?? 0;
    customers = c.count ?? 0;
    orders = o.count ?? 0;
  }

  return (
    <div className="section" style={{ paddingTop: 10 }}>
      <div className="top">
        <div>
          <div className="eyebrow">YOUR BUSINESS, AT A GLANCE</div>
          <h1>Workspace overview</h1>
          <p className="muted">Signed in as {user.email}</p>
        </div>

        <form action="/auth/signout" method="post">
          <button className="btn secondary">Sign out</button>
        </form>
      </div>

      <div className="statgrid">
        <div className="card">
          <div className="muted">PRODUCTS</div>
          <div className="stat">{products}</div>
          <span className="pill">Database count</span>
        </div>

        <div className="card">
          <div className="muted">CUSTOMERS</div>
          <div className="stat">{customers}</div>
          <span className="pill">Database count</span>
        </div>

        <div className="card">
          <div className="muted">ORDERS</div>
          <div className="stat">{orders}</div>
          <span className="pill">Database count</span>
        </div>
      </div>

      <section className="section">
        <div className="eyebrow">QUICK ACCESS</div>
        <h2>Manage your business</h2>

        <div className="cards">
          <Link className="card" href="/dashboard/products">
            <h3>Products ↗</h3>
            <p className="muted">Manage your catalogue and stock.</p>
          </Link>

          <Link className="card" href="/dashboard/customers">
            <h3>Customers ↗</h3>
            <p className="muted">Manage your customer records.</p>
          </Link>

          <Link className="card" href="/dashboard/orders">
            <h3>Orders ↗</h3>
            <p className="muted">Create and manage customer orders.</p>
          </Link>
        </div>
      </section>
    </div>
  );
}
