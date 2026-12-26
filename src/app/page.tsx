import Brand from "@/components/Brand";
import Link from "next/link";

const features = [
  {
    number: "01",
    title: "Business dashboard",
    description: "See your business activity, important numbers and daily operations in one workspace.",
    status: "CORE FOUNDATION",
  },
  {
    number: "02",
    title: "Products & inventory",
    description: "Organise products, manage stock and keep your catalogue under control.",
    status: "CORE FOUNDATION",
  },
  {
    number: "03",
    title: "Orders & customers",
    description: "Manage customer records, create orders and track payment and fulfilment.",
    status: "CORE FOUNDATION",
  },
  {
    number: "04",
    title: "Online store",
    description: "Build your own branded storefront and give customers a place to shop.",
    status: "ROADMAP",
  },
  {
    number: "05",
    title: "SHAPING Ads",
    description: "Connect Meta advertising accounts and manage campaigns from your workspace.",
    status: "ROADMAP",
  },
  {
    number: "06",
    title: "AI Business Studio",
    description: "Create product content, marketing ideas and business insights with AI.",
    status: "ROADMAP",
  },
  {
    number: "07",
    title: "Marketing automation",
    description: "Plan customer follow-ups, promotions and abandoned-cart recovery.",
    status: "ROADMAP",
  },
  {
    number: "08",
    title: "Analytics & finance",
    description: "Bring business performance, expenses and financial insights together.",
    status: "ROADMAP",
  },
  {
    number: "09",
    title: "Team & operations",
    description: "Manage staff access, suppliers, shipping and everyday workflows.",
    status: "ROADMAP",
  },
];

const plans = [
  {
    name: "Free",
    price: "₹0",
    description: "A genuinely useful starting point for growing businesses.",
    label: "START FREE",
    featured: false,
  },
  {
    name: "Starter",
    price: "₹259",
    description: "For businesses ready to organise their daily operations.",
    label: "STARTER",
    featured: false,
  },
  {
    name: "Pro",
    price: "₹649",
    description: "For businesses looking for more control and capabilities.",
    label: "MOST POPULAR",
    featured: true,
  },
  {
    name: "Creator Bundle",
    price: "₹1,039",
    description: "A bigger toolkit for creators, sellers and ambitious brands.",
    label: "CREATOR BUNDLE",
    featured: false,
  },
];

export default function Home() {
  return (
    <div className="home-page">
      <header className="shell home-nav">
        <Brand />
        <nav className="home-navlinks">
          <a href="#platform">Platform</a>
          <a href="#how-it-works">How it works</a>
          <a href="#plans">Pricing</a>
          <Link href="/login">Sign in</Link>
          <Link className="btn home-nav-cta" href="/signup">
            Get started <span>↗</span>
          </Link>
        </nav>
      </header>

      <main>
        <section className="shell home-hero">
          <div className="home-hero-copy">
            <div className="home-kicker">
              <span className="home-kicker-dot" />
              THE BUSINESS OPERATING PLATFORM
            </div>

            <h1>
              YOUR BUSINESS.
              <br />
              <span>ONE POWERFUL</span>
              <br />
              WORKSPACE.
            </h1>

            <p className="home-hero-text">
              Run your business, manage your customers, organise your orders
              and grow your brand — all from one connected workspace.
            </p>

            <div className="home-actions">
              <Link className="btn home-primary-btn" href="/signup">
                Create your workspace <span>↗</span>
              </Link>
              <Link className="btn secondary" href="/login">
                Sign in to SHAPING
              </Link>
            </div>

            <div className="home-trust-line">
              <span>BUILT FOR BUSINESS OWNERS</span>
              <span className="home-trust-divider" />
              <span>DESIGNED TO GROW WITH YOU</span>
            </div>
          </div>

          <div className="home-preview-wrap" aria-label="Illustrative SHAPING workspace preview">
            <div className="home-preview-glow" />
            <div className="home-preview">
              <div className="home-preview-top">
                <div className="home-preview-brand">
                  <span className="home-preview-mark">S.</span>
                  <span>SHAPING</span>
                </div>
                <span className="home-preview-tag">WORKSPACE PREVIEW</span>
              </div>

              <div className="home-preview-body">
                <div className="home-preview-sidebar">
                  <span className="home-side-active">Overview</span>
                  <span>Products</span>
                  <span>Customers</span>
                  <span>Orders</span>
                  <span>Analytics</span>
                </div>

                <div className="home-preview-content">
                  <div className="home-preview-heading">
                    <div>
                      <span>YOUR BUSINESS</span>
                      <strong>Overview</strong>
                    </div>
                    <span className="home-preview-avatar">S</span>
                  </div>

                  <div className="home-preview-stats">
                    <div>
                      <span>PRODUCTS</span>
                      <strong>Manage</strong>
                      <small>Catalogue</small>
                    </div>
                    <div>
                      <span>CUSTOMERS</span>
                      <strong>Connect</strong>
                      <small>Relationships</small>
                    </div>
                    <div>
                      <span>ORDERS</span>
                      <strong>Track</strong>
                      <small>Operations</small>
                    </div>
                  </div>

                  <div className="home-preview-panel">
                    <div className="home-preview-panel-head">
                      <strong>Your business, organised.</strong>
                      <span>SHAPING</span>
                    </div>
                    <div className="home-preview-bars">
                      <i />
                      <i />
                      <i />
                      <i />
                      <i />
                      <i />
                      <i />
                      <i />
                      <i />
                      <i />
                      <i />
                      <i />
                    </div>
                    <div className="home-preview-panel-foot">
                      <span>ONE WORKSPACE</span>
                      <span>MORE POSSIBILITIES ↗</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
            <div className="home-float-note">
              <span className="home-float-icon">✦</span>
              <span>
                <strong>Built to grow</strong>
                <small>One step at a time.</small>
              </span>
            </div>
          </div>
        </section>

        <section className="home-marquee" aria-label="SHAPING platform capabilities">
          <div className="shell home-marquee-inner">
            <span>BUSINESS MANAGEMENT</span>
            <i />
            <span>COMMERCE</span>
            <i />
            <span>MARKETING</span>
            <i />
            <span>AI TOOLS</span>
            <i />
            <span>GROWTH</span>
          </div>
        </section>

        <section id="platform" className="shell home-section">
          <div className="home-section-heading">
            <div>
              <div className="eyebrow">ONE PLATFORM. MANY POSSIBILITIES.</div>
              <h2>
                Everything connected.
                <br />
                <span>Built for what's next.</span>
              </h2>
            </div>
            <p className="muted">
              Start with essential business tools. Expand into commerce,
              marketing and growth as SHAPING evolves.
            </p>
          </div>

          <div className="home-feature-grid">
            {features.map((feature) => (
              <article className="home-feature-card" key={feature.number}>
                <div className="home-feature-top">
                  <span>{feature.number}</span>
                  <span className={feature.status === "ROADMAP" ? "home-status planned" : "home-status"}>
                    {feature.status}
                  </span>
                </div>
                <h3>{feature.title}</h3>
                <p>{feature.description}</p>
                <div className="home-feature-arrow">↗</div>
              </article>
            ))}
          </div>
        </section>

        <section id="how-it-works" className="home-how-section">
          <div className="shell">
            <div className="eyebrow">A CLEARER WAY TO WORK</div>
            <h2>Less scattered work.<br /><span>More business momentum.</span></h2>

            <div className="home-steps">
              <article>
                <span>01</span>
                <h3>Create your workspace</h3>
                <p>Set up your business foundation in SHAPING.</p>
              </article>
              <article>
                <span>02</span>
                <h3>Bring your business together</h3>
                <p>Organise products, customers and orders in one place.</p>
              </article>
              <article>
                <span>03</span>
                <h3>Build towards growth</h3>
                <p>Expand into more tools as the platform grows.</p>
              </article>
            </div>
          </div>
        </section>

        <section id="plans" className="shell home-section home-pricing">
          <div className="eyebrow">SIMPLE, PROPOSED PLANS</div>
          <h2>Start free. Grow your way.</h2>
          <p className="muted home-pricing-intro">
            A plan for every stage of your business journey.
          </p>

          <div className="home-plan-grid">
            {plans.map((plan) => (
              <article className={plan.featured ? "home-plan-card featured" : "home-plan-card"} key={plan.name}>
                <span className="home-plan-label">{plan.label}</span>
                <h3>{plan.name}</h3>
                <div className="home-plan-price">
                  {plan.price}<small> / month</small>
                </div>
                <p>{plan.description}</p>
                <Link className={plan.featured ? "btn home-plan-btn" : "btn secondary home-plan-btn"} href="/signup">
                  Get started <span>↗</span>
                </Link>
              </article>
            ))}
          </div>

          <p className="home-pricing-note">
            Proposed subscription pricing. Subscription checkout and paid-plan
            entitlements are not active yet. Customer order payments are a separate feature.
          </p>
        </section>

        <section className="shell home-final-cta">
          <div className="eyebrow">THE NEXT CHAPTER STARTS HERE</div>
          <h2>Ready to shape<br /><span>what comes next?</span></h2>
          <p>Create your workspace and start building with SHAPING.</p>
          <Link className="btn home-primary-btn" href="/signup">
            Get started with SHAPING <span>↗</span>
          </Link>
        </section>
      </main>

      <footer className="home-footer">
        <div className="shell home-footer-inner">
          <Brand />
          <span>BUILD WHAT'S NEXT.</span>
          <span>© {new Date().getFullYear()} SHAPING</span>
        </div>
      </footer>
    </div>
  );
}
