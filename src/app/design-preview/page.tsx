"use client";

import { useState } from "react";
import {
  LayoutDashboard, Package, Users, ShoppingBag, Megaphone,
  Sparkles, Settings, Search, Bell, Plus, ArrowUpRight,
  ArrowDownRight, MoreHorizontal, ChevronDown, Zap,
  CircleHelp, Wallet, Activity
} from "lucide-react";

const nav = [
  { name: "Overview", icon: LayoutDashboard },
  { name: "Products", icon: Package },
  { name: "Customers", icon: Users },
  { name: "Orders", icon: ShoppingBag },
  { name: "Marketing", icon: Megaphone },
  { name: "AI Studio", icon: Sparkles },
];

const orders = [
  { id: "#SH-2084", customer: "Aarav Mehta", product: "Premium Essentials", amount: "₹2,499", status: "Paid", date: "Today, 10:42 AM", initials: "AM" },
  { id: "#SH-2083", customer: "Priya Sharma", product: "Classic Collection", amount: "₹1,899", status: "Pending", date: "Today, 9:18 AM", initials: "PS" },
  { id: "#SH-2082", customer: "Rohan Kapoor", product: "Signature Pack", amount: "₹3,200", status: "Paid", date: "Yesterday", initials: "RK" },
  { id: "#SH-2081", customer: "Ananya Das", product: "Daily Essentials", amount: "₹1,250", status: "Fulfilled", date: "Yesterday", initials: "AD" },
];

const products = [
  { name: "Premium Essentials", sku: "PRD-001", category: "Essentials", price: "₹2,499", stock: "48", state: "In stock" },
  { name: "Classic Collection", sku: "PRD-002", category: "Collection", price: "₹1,899", stock: "32", state: "In stock" },
  { name: "Signature Pack", sku: "PRD-003", category: "Bundles", price: "₹3,200", stock: "4", state: "Low stock" },
  { name: "Daily Essentials", sku: "PRD-004", category: "Essentials", price: "₹1,250", stock: "76", state: "In stock" },
];

const customers = [
  { name: "Aarav Mehta", email: "aarav@example.com", orders: "12", spent: "₹18,450", initials: "AM" },
  { name: "Priya Sharma", email: "priya@example.com", orders: "8", spent: "₹12,200", initials: "PS" },
  { name: "Rohan Kapoor", email: "rohan@example.com", orders: "6", spent: "₹9,800", initials: "RK" },
  { name: "Ananya Das", email: "ananya@example.com", orders: "4", spent: "₹6,250", initials: "AD" },
];

export default function DesignPreview() {
  const [active, setActive] = useState("Overview");
  const [period, setPeriod] = useState("7 days");

  return (
    <main className="preview-shell">
      <aside className="preview-sidebar">
        <a className="preview-brand" href="/design-preview">
          <span className="preview-brand-mark">S.</span>
          <span>SHAPING<span className="preview-period">.</span></span>
        </a>

        <div className="preview-workspace">
          <span className="preview-workspace-icon">S</span>
          <span><strong>Studio Workspace</strong><small>Demo account</small></span>
          <ChevronDown size={15} />
        </div>

        <div className="preview-nav-label">WORKSPACE</div>
        <nav className="preview-nav">
          {nav.map(item => {
            const Icon = item.icon;
            return (
              <button key={item.name}
                className={active === item.name ? "preview-nav-link selected" : "preview-nav-link"}
                onClick={() => setActive(item.name)}>
                <Icon size={17} strokeWidth={1.8} />
                <span>{item.name}</span>
                {item.name === "AI Studio" && <span className="preview-new">NEW</span>}
              </button>
            );
          })}
        </nav>

        <div className="preview-sidebar-bottom">
          <div className="preview-plan">
            <div className="preview-plan-icon"><Zap size={16} /></div>
            <strong>Grow with SHAPING</strong>
            <p>Your business, all in one place.</p>
            <span>EXPLORE FEATURES ↗</span>
          </div>
          <button className="preview-nav-link"><Settings size={17} /> Settings</button>
          <button className="preview-nav-link"><CircleHelp size={17} /> Help & support</button>
          <div className="preview-profile">
            <div className="preview-avatar">SP</div>
            <span><strong>Studio Partner</strong><small>Demo workspace</small></span>
            <MoreHorizontal size={18} />
          </div>
        </div>
      </aside>

      <section className="preview-main">
        <header className="preview-topbar">
          <div className="preview-breadcrumb">Workspace <span>/</span> <strong>{active}</strong></div>
          <div className="preview-top-actions">
            <span className="preview-demo-tag"><i /> DEMO PREVIEW</span>
            <button className="preview-icon-button" aria-label="Search"><Search size={18} /></button>
            <button className="preview-icon-button preview-bell" aria-label="Notifications"><Bell size={18} /><i /></button>
            <div className="preview-top-avatar">SP</div>
          </div>
        </header>

        <div className="preview-content">
          {active === "Overview" && <>
            <div className="preview-page-heading">
              <div>
                <div className="preview-eyebrow">YOUR BUSINESS AT A GLANCE</div>
                <h1>Good morning, Partner <span>✳</span></h1>
                <p>Here's what's happening with your business today.</p>
              </div>
              <button className="preview-primary"><Plus size={16} /> New order</button>
            </div>

            <div className="preview-welcome">
              <div className="preview-welcome-copy">
                <span className="preview-live"><i /> YOUR BUSINESS IS IN MOTION</span>
                <h2>Make today<br />a <span>growth story.</span></h2>
                <p>Everything you need to manage, understand and grow your business — all in one workspace.</p>
                <button onClick={() => setActive("Orders")}>Explore your workspace <ArrowUpRight size={15} /></button>
              </div>
              <div className="preview-welcome-art">
                <div className="preview-orbit orbit-one" />
                <div className="preview-orbit orbit-two" />
                <div className="preview-art-core">S<span>.</span></div>
                <div className="preview-art-card"><Activity size={15} /><span><strong>Business momentum</strong><small>Looking good today</small></span><i /></div>
                <div className="preview-art-spark">✳</div>
              </div>
            </div>

            <div className="preview-section-title">
              <div><h2>Business performance</h2><p>A snapshot of your business activity.</p></div>
              <button className="preview-select" onClick={() => setPeriod(period === "7 days" ? "30 days" : "7 days")}>{period} <ChevronDown size={14} /></button>
            </div>

            <div className="preview-metrics">
              <article className="preview-metric featured">
                <div className="preview-metric-top"><span>VERIFIED REVENUE</span><Wallet size={17} /></div>
                <strong>₹84,250</strong>
                <div className="preview-trend"><span><ArrowUpRight size={13} /> 12.8%</span> vs previous period</div>
                <div className="preview-mini-bars">{[30,48,38,60,44,75,58,90,65,82,70,100].map((h,i)=><i key={i} style={{height:h+"%"}} />)}</div>
              </article>
              <article className="preview-metric"><div className="preview-metric-top"><span>TOTAL ORDERS</span><ShoppingBag size={17} /></div><strong>128</strong><div className="preview-trend"><span><ArrowUpRight size={13} /> 8.4%</span> vs previous period</div><div className="preview-metric-foot">Across all recorded orders</div></article>
              <article className="preview-metric"><div className="preview-metric-top"><span>CUSTOMERS</span><Users size={17} /></div><strong>86</strong><div className="preview-trend"><span><ArrowUpRight size={13} /> 6.2%</span> vs previous period</div><div className="preview-metric-foot">Total customer records</div></article>
              <article className="preview-metric"><div className="preview-metric-top"><span>PRODUCTS</span><Package size={17} /></div><strong>24</strong><div className="preview-trend neutral">4 products running low</div><div className="preview-metric-foot">Active catalogue items</div></article>
            </div>

            <div className="preview-dashboard-grid">
              <section className="preview-panel preview-chart-panel">
                <div className="preview-panel-heading"><div><h3>Revenue overview</h3><p>Your sales performance over time</p></div><button className="preview-select">This week <ChevronDown size={13} /></button></div>
                <div className="preview-chart-total"><strong>₹84,250</strong><span><ArrowUpRight size={13} /> 12.8%</span></div>
                <div className="preview-chart">
                  <div className="preview-chart-y"><span>₹20k</span><span>₹15k</span><span>₹10k</span><span>₹5k</span><span>₹0</span></div>
                  <div className="preview-chart-plot">
                    {[42,65,48,78,57,91,68].map((h,i)=><div className="preview-chart-column" key={i}><i style={{height:h+"%"}} /><span>{["MON","TUE","WED","THU","FRI","SAT","SUN"][i]}</span></div>)}
                  </div>
                </div>
              </section>
              <section className="preview-panel preview-activity-panel">
                <div className="preview-panel-heading"><div><h3>Quick insights</h3><p>Things worth your attention</p></div><Sparkles size={17} /></div>
                <div className="preview-insight"><span className="insight-symbol"><Package size={17} /></span><div><strong>Stock needs attention</strong><p>4 products have low inventory.</p></div><ArrowUpRight size={15} /></div>
                <div className="preview-insight"><span className="insight-symbol"><ShoppingBag size={17} /></span><div><strong>Orders awaiting action</strong><p>3 orders need your attention.</p></div><ArrowUpRight size={15} /></div>
                <div className="preview-insight"><span className="insight-symbol"><Users size={17} /></span><div><strong>New customer activity</strong><p>8 customers joined this week.</p></div><ArrowUpRight size={15} /></div>
              </section>
            </div>

            <section className="preview-panel preview-orders-panel">
              <div className="preview-panel-heading"><div><h3>Recent orders</h3><p>Keep track of your latest sales.</p></div><button className="preview-text-link" onClick={() => setActive("Orders")}>View all orders <ArrowUpRight size={14} /></button></div>
              <OrderTable />
            </section>
          </>}

          {active === "Products" && <DataPage title="Products" subtitle="Manage your catalogue, pricing and inventory." action="Add product" columns={["PRODUCT","SKU","CATEGORY","PRICE","STOCK"]} rows={products.map(p=>[p.name,p.sku,p.category,p.price,p.stock+" units · "+p.state])} />}
          {active === "Customers" && <DataPage title="Customers" subtitle="Build stronger relationships with your customers." action="Add customer" columns={["CUSTOMER","EMAIL","ORDERS","TOTAL SPENT"]} rows={customers.map(c=>[c.name,c.email,c.orders,c.spent])} />}
          {active === "Orders" && <><div className="preview-page-heading"><div><div className="preview-eyebrow">SALES MANAGEMENT</div><h1>Orders</h1><p>Manage orders and keep fulfilment moving.</p></div><button className="preview-primary"><Plus size={16} /> New order</button></div><section className="preview-panel preview-orders-panel"><div className="preview-panel-heading"><div><h3>All orders</h3><p>Recent activity in your store.</p></div><span className="preview-demo-tag">SAMPLE DATA</span></div><OrderTable /></section></>}
          {active === "Marketing" && <FeaturePage icon={<Megaphone size={25}/>} title="Marketing that moves business forward." text="Bring your campaigns, customer communication and growth ideas together in one place." items={["Campaign management","Customer engagement","Marketing performance"]} />}
          {active === "AI Studio" && <FeaturePage icon={<Sparkles size={25}/>} title="Meet your business creative studio." text="A space for ideas, content and smarter ways to grow your brand." items={["AI content assistant","Creative campaign ideas","Business growth insights"]} />}
        </div>

        <footer className="preview-footer"><span>SHAPING<span className="preview-period">.</span> <i>YOUR BUSINESS, ONE WORKSPACE.</i></span><span>DESIGN PREVIEW · FICTIONAL DATA</span></footer>
      </section>
    </main>
  );
}

function OrderTable() {
  return <div className="preview-table-wrap"><table className="preview-table"><thead><tr><th>ORDER</th><th>CUSTOMER</th><th>PRODUCT</th><th>AMOUNT</th><th>STATUS</th><th>DATE</th></tr></thead><tbody>{orders.map(o=><tr key={o.id}><td className="preview-order-id">{o.id}</td><td><span className="preview-customer"><i>{o.initials}</i>{o.customer}</span></td><td>{o.product}</td><td className="preview-amount">{o.amount}</td><td><span className={"preview-status "+o.status.toLowerCase()}>{o.status}</span></td><td>{o.date}</td></tr>)}</tbody></table></div>;
}

function DataPage({title,subtitle,action,columns,rows}:{title:string;subtitle:string;action:string;columns:string[];rows:string[][]}) {
  return <><div className="preview-page-heading"><div><div className="preview-eyebrow">BUSINESS MANAGEMENT</div><h1>{title}</h1><p>{subtitle}</p></div><button className="preview-primary"><Plus size={16}/>{action}</button></div><div className="preview-metrics preview-small-metrics"><article className="preview-metric"><span className="preview-metric-top">TOTAL {title.toUpperCase()}</span><strong>{title==="Products"?"24":"86"}</strong><div className="preview-metric-foot">In your demo workspace</div></article><article className="preview-metric"><span className="preview-metric-top">RECENT ACTIVITY</span><strong>12</strong><div className="preview-metric-foot">Added this month</div></article><article className="preview-metric"><span className="preview-metric-top">STATUS</span><strong>Active</strong><div className="preview-metric-foot">Your workspace is organised</div></article></div><section className="preview-panel preview-orders-panel"><div className="preview-panel-heading"><div><h3>All {title.toLowerCase()}</h3><p>Sample records for design preview.</p></div><span className="preview-demo-tag">SAMPLE DATA</span></div><div className="preview-table-wrap"><table className="preview-table"><thead><tr>{columns.map(c=><th key={c}>{c}</th>)}</tr></thead><tbody>{rows.map((r,i)=><tr key={i}>{r.map((v,j)=><td key={j}>{v}</td>)}</tr>)}</tbody></table></div></section></>;
}

function FeaturePage({icon,title,text,items}:{icon:React.ReactNode;title:string;text:string;items:string[]}) {
  return <div className="preview-feature-page"><div className="preview-feature-icon">{icon}</div><div className="preview-eyebrow">THE NEXT CHAPTER OF YOUR BUSINESS</div><h1>{title}</h1><p>{text}</p><div className="preview-feature-grid">{items.map((item,i)=><article key={item}><span>0{i+1}</span><h3>{item}</h3><p>Designed to help you work smarter and build momentum.</p><ArrowUpRight size={17}/></article>)}</div><span className="preview-demo-tag">CONCEPT PREVIEW · NOT CONNECTED</span></div>;
}
