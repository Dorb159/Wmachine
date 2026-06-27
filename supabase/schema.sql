create extension if not exists pgcrypto;

-- Profiles table
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default 'Customer',
  email text not null default '',
  phone text not null default '',
  address text not null default '',
  role text not null default 'customer' check (role in ('customer', 'rider', 'staff', 'admin')),
  loyalty_points integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Orders table
create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid references auth.users(id) on delete cascade,
  customer_name text not null,
  service_type text not null check (service_type in ('Wash & Fold', 'Wash & Dry', 'Dry Cleaning', 'Ironing')),
  status text not null check (status in ('Pending', 'Pickup Scheduled', 'Picked Up', 'Washing', 'Drying', 'Folding', 'Ready for Delivery', 'Delivered')),
  pickup_date date not null,
  pickup_time text not null,
  special_instructions text,
  estimated_cost numeric(12, 2) not null default 0,
  weight numeric(12, 2),
  rider_id uuid references auth.users(id) on delete set null,
  rider_name text,
  payment_method text not null check (payment_method in ('Cash on Delivery', 'GCash', 'Maya', 'Credit/Debit Card')),
  is_paid boolean not null default false,
  rating integer check (rating >= 1 and rating <= 5),
  review text,
  complaints text,
  pickup_proof text,
  delivery_proof text,
  customer_signature text,
  qr_code text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Inventory table
create table if not exists public.inventory (
  id text primary key,
  name text not null,
  quantity numeric(12, 2) not null default 0,
  unit text not null,
  updated_at timestamptz not null default now()
);

-- Audit logs table
create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  user_name text not null,
  action text not null,
  timestamp timestamptz not null default now()
);

-- Enable RLS
alter table public.profiles enable row level security;
alter table public.orders enable row level security;
alter table public.inventory enable row level security;
alter table public.audit_logs enable row level security;

-- Policies for Profiles
create policy "Users can read all profiles"
  on public.profiles for select
  using (true);

create policy "Users can update their own profile"
  on public.profiles for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

create policy "Users can insert their own profile"
  on public.profiles for insert
  with check (auth.uid() = id);

-- Policies for Orders
create policy "Customers can see their own orders, others can see if authorized"
  on public.orders for select
  using (true); -- simplified for multi-role access in demo environment

create policy "Anyone can insert orders"
  on public.orders for insert
  with check (true);

create policy "Anyone can update orders"
  on public.orders for update
  using (true)
  with check (true);

-- Policies for Inventory
create policy "Anyone can read inventory"
  on public.inventory for select
  using (true);

create policy "Anyone can update inventory"
  on public.inventory for update
  using (true)
  with check (true);

-- Policies for Audit Logs
create policy "Anyone can read audit logs"
  on public.audit_logs for select
  using (true);

create policy "Anyone can insert audit logs"
  on public.audit_logs for insert
  with check (true);
