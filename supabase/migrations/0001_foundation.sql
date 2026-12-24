-- SHAPING foundation schema. Apply in Supabase SQL Editor.
create extension if not exists pgcrypto;
create table if not exists public.businesses (
 id uuid primary key default gen_random_uuid(), name text not null check (char_length(name) between 1 and 120), owner_id uuid not null references auth.users(id) on delete cascade, created_at timestamptz not null default now()
);
create table if not exists public.profiles (
 id uuid primary key references auth.users(id) on delete cascade, email text, full_name text, role text not null default 'customer' check (role in ('customer','owner','support')), business_id uuid references public.businesses(id) on delete set null, created_at timestamptz not null default now()
);
create table if not exists public.products (
 id uuid primary key default gen_random_uuid(), business_id uuid not null references public.businesses(id) on delete cascade, name text not null check (char_length(name) between 1 and 180), description text, sku text, price_paise bigint not null default 0 check (price_paise >= 0), created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create table if not exists public.customers (
 id uuid primary key default gen_random_uuid(), business_id uuid not null references public.businesses(id) on delete cascade, name text not null check (char_length(name) between 1 and 180), email text, phone text, created_at timestamptz not null default now()
);
create table if not exists public.orders (
 id uuid primary key default gen_random_uuid(), business_id uuid not null references public.businesses(id) on delete cascade, customer_id uuid references public.customers(id) on delete set null, status text not null default 'pending' check (status in ('pending','confirmed','fulfilled','cancelled')), total_paise bigint not null default 0 check (total_paise >= 0), created_at timestamptz not null default now()
);
create table if not exists public.order_items (
 id uuid primary key default gen_random_uuid(), order_id uuid not null references public.orders(id) on delete cascade, business_id uuid not null references public.businesses(id) on delete cascade, product_id uuid references public.products(id) on delete set null, product_name text not null, quantity integer not null check (quantity > 0), unit_price_paise bigint not null check (unit_price_paise >= 0), line_total_paise bigint not null check (line_total_paise >= 0)
);
create table if not exists public.plans (
 id text primary key, name text not null, monthly_price_paise bigint not null check(monthly_price_paise >= 0), status text not null default 'proposed' check(status in ('proposed','active','archived')), created_at timestamptz not null default now()
);
insert into public.plans(id,name,monthly_price_paise,status) values ('starter','Starter',25900,'proposed'),('pro','Pro',64900,'proposed'),('creator','Creator Bundle',103900,'proposed') on conflict(id) do nothing;

create or replace function public.handle_new_user() returns trigger language plpgsql security definer set search_path = '' as $$
declare new_business_id uuid; business_name text;
begin
 business_name := coalesce(nullif(trim(new.raw_user_meta_data->>'business_name'),''),'My Business');
 insert into public.businesses(name,owner_id) values (business_name,new.id) returning id into new_business_id;
 insert into public.profiles(id,email,full_name,role,business_id) values(new.id,new.email,new.raw_user_meta_data->>'full_name','customer',new_business_id);
 return new;
end; $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users for each row execute procedure public.handle_new_user();

alter table public.businesses enable row level security;
alter table public.profiles enable row level security;
alter table public.products enable row level security;
alter table public.customers enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.plans enable row level security;

create policy "business members can read own business" on public.businesses for select to authenticated using (owner_id = (select auth.uid()));
create policy "business owner can update own business" on public.businesses for update to authenticated using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
create policy "users read own profile" on public.profiles for select to authenticated using (id = (select auth.uid()));
-- No client-side profile update policy: role and workspace membership are changed only by trusted administration.
create policy "business scoped products" on public.products for all to authenticated using (exists(select 1 from public.businesses b where b.id=business_id and b.owner_id=(select auth.uid()))) with check (exists(select 1 from public.businesses b where b.id=business_id and b.owner_id=(select auth.uid())));
create policy "business scoped customers" on public.customers for all to authenticated using (exists(select 1 from public.businesses b where b.id=business_id and b.owner_id=(select auth.uid()))) with check (exists(select 1 from public.businesses b where b.id=business_id and b.owner_id=(select auth.uid())));
create policy "business scoped orders" on public.orders for all to authenticated using (exists(select 1 from public.businesses b where b.id=business_id and b.owner_id=(select auth.uid()))) with check (exists(select 1 from public.businesses b where b.id=business_id and b.owner_id=(select auth.uid())));
create policy "business scoped order items" on public.order_items for all to authenticated using (exists(select 1 from public.businesses b where b.id=business_id and b.owner_id=(select auth.uid()))) with check (exists(select 1 from public.businesses b where b.id=business_id and b.owner_id=(select auth.uid())));
create policy "authenticated can read proposed plans" on public.plans for select to authenticated using (true);

create index if not exists products_business_created_idx on public.products(business_id,created_at desc);
create index if not exists customers_business_created_idx on public.customers(business_id,created_at desc);
create index if not exists orders_business_created_idx on public.orders(business_id,created_at desc);
create index if not exists order_items_order_idx on public.order_items(order_id);
