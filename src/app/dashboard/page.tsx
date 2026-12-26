import Link from 'next/link';
import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';

export const dynamic = 'force-dynamic';

const money = (paise: number) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(paise / 100);

export default async function Dashboard() {
  const supabase = await createClient();

  if (!supabase) {
    return <div className="notice">Supabase is not configured.</div>;
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect('/login');

  const { data: profile } = await supabase
    .from('profiles')
    .select('business_id')
    .eq('id', user.id)
    .maybeSingle();

  const businessId = profile?.business_id;

  let products = 0;
  let customers = 0;
  let orders = 0;
  let pendingOrders = 0;
  let revenue = 0;
  let revenueAvailable = false;

  type RecentOrder = {
    id: string;
    status: string;
    total_paise: number;
    created_at: string;
  };

  let recentOrders: RecentOrder[] = [];

  if (businessId) {
    const [p, c, o, pending, recent] = await Promise.all([
      supabase.from('products')
        .select('id', { count: 'exact', head: true })
        .eq('business_id', businessId),

      supabase.from('customers')
        .select('id', { count: 'exact', head: true })
        .eq('business_id', businessId),

      supabase.from('orders')
        .select('id', { count: 'exact', head: true })
        .eq('business_id', businessId),

      supabase.from('orders')
        .select('id', { count: 'exact', head: true })
        .eq('business_id', businessId)
        .eq('status', 'pending'),

      supabase.from('orders')
        .select('id,status,total_paise,created_at')
        .eq('business_id', businessId)
        .order('created_at', { ascending: false })
        .limit(5),
    ]);

    products = p.count ?? 0;
    customers = c.count ?? 0;
    orders = o.count ?? 0;
    pendingOrders = pending.count ?? 0;
    recentOrders = (recent.data ?? []) as RecentOrder[];

    try {
      const admin = createAdminClient();

      const { data: payments, error } = await admin
        .from('payments')
        .select('amount_paise')
        .eq('business_id', businessId)
        .eq('status', 'paid');

      if (!error && payments) {
        revenue = payments.reduce(
          (total, payment) => total + Number(payment.amount_paise || 0),
          0
        );
        revenueAvailable = true;
      } else {
        console.error('Dashboard revenue lookup failed:', error);
      }
    } catch (error) {
      console.error('Dashboard revenue unavailable:', error);
    }
  }

  return (
    <div className="overview">
      <header className="overview-header">
        <div>
          <div className="overview-eyebrow">YOUR BUSINESS COMMAND CENTRE</div>
          <h1>Overview</h1>
          <p>Welcome back. Here's what's happening in your business.</p>
        </div>

        <form action="/auth/signout" method="post">
          <button className="btn secondary">Sign out</button>
        </form>
      </header>

      <section className="overview-welcome">
        <div>
          <span className="overview-live-dot" />
          WORKSPACE ACTIVE
          <h2>Make every day count.</h2>
          <p>Your business activity, organised in one place.</p>
        </div>
        <div className="overview-welcome-mark">S.</div>
      </section>

      <section className="overview-metrics">
        <article className="overview-metric overview-revenue">
          <span className="overview-metric-label">VERIFIED REVENUE</span>
          <strong>{revenueAvailable ? money(revenue) : 'Unavailable'}</strong>
          <span className="overview-metric-note">
            {revenueAvailable ? 'Successfully paid orders' : 'Payment data could not be loaded'}
          </span>
        </article>

        <article className="overview-metric">
          <span className="overview-metric-label">TOTAL ORDERS</span>
          <strong>{orders}</strong>
          <span className="overview-metric-note">All recorded orders</span>
        </article>

        <article className="overview-metric">
          <span className="overview-metric-label">PENDING ORDERS</span>
          <strong>{pendingOrders}</strong>
          <span className="overview-metric-note">Awaiting payment or action</span>
        </article>

        <article className="overview-metric">
          <span className="overview-metric-label">PRODUCTS</span>
          <strong>{products}</strong>
          <span className="overview-metric-note">Products in your catalogue</span>
        </article>

        <article className="overview-metric">
          <span className="overview-metric-label">CUSTOMERS</span>
          <strong>{customers}</strong>
          <span className="overview-metric-note">Customer records</span>
        </article>
      </section>

      <section className="overview-section">
        <div className="overview-section-heading">
          <div>
            <span className="overview-eyebrow">YOUR WORKSPACE</span>
            <h2>Manage your business</h2>
          </div>
        </div>

        <div className="overview-shortcuts">
          <Link href="/dashboard/products" className="overview-shortcut">
            <span className="overview-shortcut-icon">▦</span>
            <span><strong>Products</strong><small>Catalogue and inventory</small></span>
            <span className="overview-arrow">↗</span>
          </Link>

          <Link href="/dashboard/customers" className="overview-shortcut">
            <span className="overview-shortcut-icon">♙</span>
            <span><strong>Customers</strong><small>Customer relationships</small></span>
            <span className="overview-arrow">↗</span>
          </Link>

          <Link href="/dashboard/orders" className="overview-shortcut">
            <span className="overview-shortcut-icon">▤</span>
            <span><strong>Orders</strong><small>Sales and fulfilment</small></span>
            <span className="overview-arrow">↗</span>
          </Link>
        </div>
      </section>

      <section className="overview-section overview-recent">
        <div className="overview-section-heading">
          <div>
            <span className="overview-eyebrow">LATEST ACTIVITY</span>
            <h2>Recent orders</h2>
          </div>
          <Link href="/dashboard/orders" className="overview-view-all">
            View all ↗
          </Link>
        </div>

        {recentOrders.length === 0 ? (
          <div className="overview-empty">
            <strong>No orders yet</strong>
            <p>Your latest orders will appear here.</p>
            <Link href="/dashboard/orders">Go to orders ↗</Link>
          </div>
        ) : (
          <div className="overview-order-list">
            {recentOrders.map((order) => (
              <div className="overview-order" key={order.id}>
                <div className="overview-order-symbol">↗</div>
                <div className="overview-order-info">
                  <strong>Order #{order.id.slice(0, 8)}</strong>
                  <span>
                    {new Date(order.created_at).toLocaleDateString('en-IN', {
                      day: 'numeric',
                      month: 'short',
                      year: 'numeric',
                    })}
                  </span>
                </div>
                <div className="overview-order-total">
                  <strong>{money(Number(order.total_paise))}</strong>
                  <span className={`overview-status status-${order.status}`}>
                    {order.status}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <footer className="overview-footer">
        SHAPING · YOUR BUSINESS, ONE WORKSPACE.
      </footer>
    </div>
  );
}
