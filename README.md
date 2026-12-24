# SHAPING — BUILD WHAT'S NEXT.

A mobile-first Next.js + TypeScript foundation for the SHAPING business SaaS platform. The project is structured for GitHub and Vercel deployment and uses Supabase Auth/Postgres when configured.

## Included in this ZIP

- Next.js App Router, React and TypeScript.
- Responsive public landing page and draft pricing display.
- Supabase email/password sign-up and sign-in screens, email callback handling and session refresh middleware.
- New-account trigger that creates a business workspace and customer profile.
- Customer dashboard with database-backed product, customer and order counts.
- Separate `/admin` route with server-side authentication and owner-role check.
- Mobile customer workspace UI to create/list products, customers and orders, backed by GET/POST APIs.
- Orders GET/POST API foundation; order line prices are read from the workspace's product records.
- PostgreSQL schema, indexes, proposed plan catalogue and tenant-scoped RLS policies.
- SHAPING dark / electric-lime visual system, designed for phone screens.
- `.env.example`, `.gitignore`, and this Android-first guide.

## Honest feature status

| Capability | Status in this ZIP |
|---|---|
| Public landing page | Implemented foundation |
| Customer registration/login | Supabase integration; requires configuration and live testing |
| Customer workspace | Created by database trigger on sign-up |
| Customer dashboard | Implemented; counts products/customers/orders |
| Products | Create/list UI and GET/POST API; edit/delete not included |
| Customers | Create/list UI and GET/POST API; edit/archive not included |
| Orders | Create/list UI and GET/POST API with workspace validation; one product line per order UI; no stock reservation |
| Owner/admin route | Server-side owner-role gate; directory, plan editor and management actions not complete |
| Store Builder | Navigation/foundation only; no published storefront or custom domains |
| Subscription/billing | Draft plan catalogue only; no checkout, payment capture, webhooks or entitlements |
| AI Assistant | Not connected; no model calls or AI-generated output |
| Automation Center | Not connected; no background workers or execution engine |
| Analytics | Dashboard counts only; no event pipeline or revenue analytics |
| Integrations | Not connected; no Meta, Google, email, shipping or accounting OAuth |
| MFA, audit log, rate limits | Must be configured/implemented and tested before production use |

No payment, refund, ad spend, email/SMS campaign, AI action or automation is performed by this project. Plan prices (₹259, ₹649, ₹1,039 per month) are proposed placeholders from the supplied admin prototype, not validated commercial offers.

## Requirements

- Node.js 20.9 or later and npm (for build/development; use GitHub + Vercel from Android if you do not have a computer).
- A Supabase project (free tier may be sufficient for initial testing; check current limits/pricing).
- A GitHub account and a Vercel account.

## Supabase setup

1. Create a project at [Supabase](https://supabase.com/). Keep database credentials private.
2. Open **Project Settings → API** and copy the Project URL and publishable/anon key.
3. Open **SQL Editor** in the Supabase dashboard.
4. Open `supabase/migrations/0001_foundation.sql` from this repository, copy the entire file, paste it into SQL Editor and run it once.
5. In **Authentication → URL Configuration**, set the Site URL to your Vercel URL after deployment (for local development use `http://localhost:3000`). Add the relevant redirect URL(s).
6. Configure email confirmation and password recovery. Test with two separate accounts.
7. Never put the Supabase `service_role` key in this project, GitHub, a browser variable, or any `NEXT_PUBLIC_` variable.

### Provision the owner account safely

Do not create a public owner-registration form. First sign up using the intended owner email and confirm the account. In Supabase SQL Editor, identify the exact Auth user UUID in **Authentication → Users**, then run this trusted-admin operation with that UUID:

```sql
update public.profiles
set role = 'owner'
where id = 'PASTE_VERIFIED_AUTH_USER_UUID_HERE';
```

The profile table deliberately has no client-side update policy. Only a trusted database administrator should change roles. Enable MFA for the owner account and protect Supabase project access.

## Android-only GitHub upload

You can do the repository upload entirely in Chrome on your Android phone:

1. Download the ZIP supplied with this project and extract it using **Files by Google** or your phone's file manager.
2. Sign in to [GitHub](https://github.com/) in Chrome. Create a new **private** repository named `shaping-launchkit` (or your preferred name). Do not initialise it with a README if you intend to upload this folder as-is.
3. Open the new repository and use **Add file → Upload files**. In the Android file picker, select the extracted project files and folders. If the picker does not allow selecting a whole folder, use GitHub's mobile web upload in desktop-site mode or upload the ZIP as a release/asset and use a cloud development environment such as GitHub Codespaces to extract/commit it. The repository root must contain `package.json`, `src/`, `supabase/`, `README.md`, and `tsconfig.json` (not an extra nested project folder).
4. Commit the upload to the `main` branch. Keep the repository private until you have checked that no secrets were added.
5. Do not upload `.env.local`. The `.gitignore` excludes it.

Alternative: GitHub Codespaces can provide a browser-based development terminal on supported plans. It is optional; the project ZIP itself does not require a laptop.

## Vercel deployment from Android

1. Open [Vercel](https://vercel.com/) in Chrome and sign in with GitHub.
2. Choose **Add New → Project**, import your `shaping-launchkit` repository.
3. Framework should be detected as Next.js. Keep the default build command (`npm run build`) and output settings.
4. In **Environment Variables**, add:
   - `NEXT_PUBLIC_SUPABASE_URL` = your Supabase project URL
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY` = your Supabase publishable/anon key
   - `NEXT_PUBLIC_SITE_URL` = your deployed URL (for example `https://your-project.vercel.app`)
5. Deploy. After the first deployment, add the exact Vercel domain to Supabase Auth URL Configuration and redeploy if required.
6. Test sign-up, email confirmation, sign-in, dashboard and owner route. Check logs in Vercel if anything fails.

## Local development / production build

```bash
npm install
cp .env.example .env.local
# Fill .env.local with Supabase URL and anon/publishable key
npm run dev
```

To verify a production build:

```bash
npm run typecheck
npm run build
```

The build can be compiled without live Supabase credentials; authentication and database features cannot be functionally tested until you configure a Supabase project. A successful compile is not a security audit or a guarantee of production readiness.

## Security and launch checklist

- Verify RLS isolation with at least two customer accounts and attempt cross-tenant reads/writes.
- Review SQL policies and trigger behavior with a qualified developer before real customer data is stored.
- Configure Supabase MFA, email confirmation, password recovery, backups and redirect allowlists.
- Add rate limiting, abuse controls, monitoring, audit events and incident recovery.
- Implement server-side payment provider integration and signed, idempotent webhooks before charging customers.
- Separate subscription revenue from any customer advertising-fund liability. Do not hold or move customer money until the legal/provider model is confirmed.
- Implement stock-safe transactional order processing before relying on inventory quantities.
- Add privacy policy, terms, refund/cancellation terms, support contact and applicable tax/GST handling before public commercial launch.
- Complete accessibility, mobile, load, penetration and end-to-end tests.

## API quick reference

All endpoints require an authenticated Supabase session and derive the workspace from the signed-in profile; clients cannot choose another tenant's business ID.

- `GET /api/products` · `POST /api/products` — body: `{ "name": "Item", "description": "Optional", "sku": "SKU-1", "price_paise": 12500 }`
- `GET /api/customers` · `POST /api/customers` — body: `{ "name": "Customer", "email": "customer@example.com", "phone": "..." }`
- `GET /api/orders` · `POST /api/orders` — body: `{ "customer_id": null, "items": [{ "product_id": "UUID", "quantity": 2 }] }`

Prices are integer paise (₹125.00 = 12500 paise). API endpoints are foundations and need further validation, rate limiting and end-to-end tests before public use.
