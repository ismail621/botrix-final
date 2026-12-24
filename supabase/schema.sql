-- ============================================================================
-- Botrix — Robotics & AI | Complete Supabase Schema + RLS + Storage + Realtime
-- Run this entire file in Supabase Dashboard -> SQL Editor -> New Query
-- ============================================================================

create extension if not exists "pgcrypto";

-- 1. ENUMS
do $$ begin
  create type user_role as enum ('client', 'admin', 'manager');
exception when duplicate_object then null; end $$;

do $$ begin
  create type order_status as enum (
    'pending',
    'reviewing',
    'in_production',
    'quality_check',
    'ready',
    'shipped',
    'completed',
    'cancelled'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type payment_status as enum ('unpaid', 'deposit_paid', 'paid', 'refunded');
exception when duplicate_object then null; end $$;

-- 2. PROFILES (extends auth.users)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  full_name text not null default '',
  phone text not null default '',
  university text default '',
  role user_role not null default 'client',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Security helper functions
create or replace function public.get_my_role()
returns user_role
language sql stable security definer set search_path = public
as $$
  select role from public.profiles where id = auth.uid();
$$;

create or replace function public.is_manager()
returns boolean
language sql stable security definer set search_path = public
as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'manager');
$$;

create or replace function public.is_staff()
returns boolean
language sql stable security definer set search_path = public
as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role in ('admin', 'manager'));
$$;

-- Auto-create profile on signup
create or replace function public.handle_new_user()
returns trigger
language plpgsql security definer set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name, phone, role)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'full_name', ''),
    coalesce(new.raw_user_meta_data->>'phone', ''),
    'client'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- 3. COURSES
create table if not exists public.courses (
  id uuid primary key default gen_random_uuid(),
  slug text unique,
  title_ar text not null,
  title_en text not null,
  category text not null default 'electronics',
  level_ar text not null default 'مبتدئ',
  level_en text not null default 'Beginner',
  duration_hours integer not null default 24,
  sessions_count integer not null default 8,
  price numeric(10,2) not null default 0,
  original_price numeric(10,2),
  description_ar text not null default '',
  description_en text not null default '',
  syllabus_ar jsonb not null default '[]'::jsonb,
  syllabus_en jsonb not null default '[]'::jsonb,
  image_url text default '',
  is_active boolean not null default true,
  is_featured boolean not null default false,
  seats_available integer not null default 20,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 4. 3D PRINTING MATERIALS
create table if not exists public.materials_3d (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  name_ar text not null,
  density_g_cm3 numeric(6,3) not null default 1.24,
  price_per_gram numeric(8,3) not null default 1.80,
  colors jsonb not null default '["Black","White","Cyan","Purple","Gray","Red"]'::jsonb,
  description_ar text default '',
  description_en text default '',
  is_active boolean not null default true,
  sort_order integer not null default 0,
  updated_at timestamptz not null default now()
);

-- 5. LASER CUTTING MATERIALS
create table if not exists public.materials_laser (
  id uuid primary key default gen_random_uuid(),
  name_ar text not null,
  name_en text not null,
  category text not null default 'wood', -- wood | acrylic | other
  thickness_mm numeric(5,2) not null default 3,
  price_per_minute numeric(8,2) not null default 8,
  material_cost_per_cm2 numeric(8,4) not null default 0.04,
  cut_speed_mm_per_min numeric(8,2) not null default 450,
  engrave_price_per_cm2 numeric(8,2) not null default 0.35,
  is_active boolean not null default true,
  sort_order integer not null default 0,
  updated_at timestamptz not null default now()
);

-- 6. PRICING & MACHINE SETTINGS (single row id = 1)
create table if not exists public.pricing_settings (
  id integer primary key default 1 check (id = 1),
  -- 3D Printer settings
  printer_max_x_mm numeric(6,1) not null default 220,
  printer_max_y_mm numeric(6,1) not null default 220,
  printer_max_z_mm numeric(6,1) not null default 250,
  min_order_3d numeric(10,2) not null default 50,
  setup_fee_3d numeric(10,2) not null default 20,
  support_fee_percent numeric(5,2) not null default 15,
  infill_base_shell_ratio numeric(4,2) not null default 0.28,
  layer_012_multiplier numeric(4,2) not null default 1.35,
  layer_020_multiplier numeric(4,2) not null default 1.00,
  layer_028_multiplier numeric(4,2) not null default 0.85,
  grams_per_hour_speed numeric(6,2) not null default 14,
  machine_cost_per_hour numeric(8,2) not null default 18,
  bulk_discount_5_percent numeric(5,2) not null default 10,
  bulk_discount_10_percent numeric(5,2) not null default 18,
  -- Laser Cutter settings
  laser_max_x_mm numeric(6,1) not null default 900,
  laser_max_y_mm numeric(6,1) not null default 600,
  min_order_laser numeric(10,2) not null default 40,
  setup_fee_laser numeric(10,2) not null default 25,
  deposit_percent numeric(5,2) not null default 50,
  updated_at timestamptz not null default now()
);

-- 7. SHIPPING ZONES
create table if not exists public.shipping_zones (
  id uuid primary key default gen_random_uuid(),
  name_ar text not null,
  name_en text not null,
  price numeric(10,2) not null default 0,
  eta_ar text not null default '2-3 أيام عمل',
  eta_en text not null default '2-3 business days',
  is_active boolean not null default true
);

-- 8. ORDERS & ORDER ITEMS
create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number text unique not null,
  user_id uuid references public.profiles(id) on delete set null,
  customer_name text not null,
  customer_email text not null,
  customer_phone text not null,
  status order_status not null default 'pending',
  payment_method text not null default 'instapay', -- instapay | vodafone_cash | cash_on_pickup
  payment_type text not null default 'deposit', -- deposit | full
  payment_status payment_status not null default 'unpaid',
  receipt_url text default '',
  delivery_method text not null default 'pickup', -- pickup | shipping
  shipping_zone text default '',
  shipping_address text default '',
  shipping_cost numeric(10,2) not null default 0,
  promo_code text default '',
  discount_amount numeric(10,2) not null default 0,
  subtotal numeric(10,2) not null default 0,
  total numeric(10,2) not null default 0,
  deposit_amount numeric(10,2) not null default 0,
  customer_notes text default '',
  internal_notes text default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  item_type text not null, -- course | 3d_print | laser_cut | student_project
  title_ar text not null,
  title_en text not null,
  quantity integer not null default 1,
  unit_price numeric(10,2) not null default 0,
  total_price numeric(10,2) not null default 0,
  specs jsonb not null default '{}'::jsonb,
  file_url text default '',
  file_name text default ''
);

-- 9. SUPPORT TICKETS & MESSAGES
create table if not exists public.support_tickets (
  id uuid primary key default gen_random_uuid(),
  ticket_number text unique not null,
  user_id uuid references public.profiles(id) on delete set null,
  customer_name text not null,
  customer_email text not null,
  customer_phone text default '',
  subject text not null,
  order_number text default '',
  status text not null default 'open', -- open | answered | closed
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.ticket_messages (
  id uuid primary key default gen_random_uuid(),
  ticket_id uuid not null references public.support_tickets(id) on delete cascade,
  sender_id uuid references public.profiles(id) on delete set null,
  sender_name text not null,
  sender_role user_role not null default 'client',
  body text not null,
  attachment_url text default '',
  created_at timestamptz not null default now()
);

-- 10. PORTFOLIO, PROMOS, CERTIFICATES, SITE SETTINGS, AUDIT LOGS
create table if not exists public.portfolio_items (
  id uuid primary key default gen_random_uuid(),
  title_ar text not null,
  title_en text not null,
  category text not null default 'ugv', -- ugv | electronics | 3d_print | laser | graduation
  description_ar text default '',
  description_en text default '',
  tags jsonb not null default '[]'::jsonb,
  image_url text default '',
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.promo_codes (
  id uuid primary key default gen_random_uuid(),
  code text unique not null,
  discount_percent numeric(5,2) not null default 10,
  max_discount numeric(10,2),
  min_order numeric(10,2) not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.certificates (
  id uuid primary key default gen_random_uuid(),
  code text unique not null,
  student_name text not null,
  course_title_ar text not null,
  course_title_en text not null,
  issued_at date not null default current_date,
  grade text default 'Excellent',
  is_valid boolean not null default true
);

create table if not exists public.site_settings (
  id integer primary key default 1 check (id = 1),
  brand_name text not null default 'Botrix',
  tagline_ar text not null default 'روبوتكس وذكاء اصطناعي — من الفكرة للتنفيذ',
  tagline_en text not null default 'Robotics & AI — From Concept to Reality',
  hero_title_ar text not null default 'ابني مستقبلك الهندسي مع Botrix',
  hero_title_en text not null default 'Build Your Engineering Future with Botrix',
  hero_subtitle_ar text not null default 'كورسات عملية في Electronics و Arduino و UGV، تنفيذ مشاريع الطلاب والتخرج، وطباعة 3D وتقطيع ليزر بتسعير فوري أونلاين.',
  hero_subtitle_en text not null default 'Hands-on courses in Electronics, Arduino & UGV, student graduation projects, and instant online quoting for 3D printing & laser cutting.',
  announcement_ar text default 'خصم 10% للطلاب على أول طلب طباعة 3D باستخدام كود: BOTRIX10',
  announcement_en text default '10% Student Discount on your first 3D print order with code: BOTRIX10',
  show_announcement boolean not null default true,
  whatsapp text not null default '01019160987',
  phone text not null default '01019160987',
  email text not null default 'contact@botrix-ai.com',
  facebook_url text not null default 'https://www.facebook.com/profile.php?id=61595659625508',
  instapay_handle text not null default 'botrix@instapay',
  vodafone_cash text not null default '01019160987',
  address_ar text not null default 'مصر — شحن لجميع المحافظات واستلام مباشر من المقر',
  address_en text not null default 'Egypt — Nationwide shipping & direct workshop pickup',
  working_hours_ar text not null default 'السبت – الخميس: 10 صباحاً – 9 مساءً',
  working_hours_en text not null default 'Sat – Thu: 10:00 AM – 9:00 PM',
  updated_at timestamptz not null default now()
);

create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles(id) on delete set null,
  actor_name text not null,
  actor_role user_role not null,
  action text not null,
  entity text not null,
  details text default '',
  created_at timestamptz not null default now()
);

-- ============================================================================
-- ROW LEVEL SECURITY (RLS)
-- Enforces strict separation between Client, Admin (orders view + chat ONLY),
-- and Manager (full permissions) directly inside PostgreSQL!
-- ============================================================================

alter table public.profiles enable row level security;
alter table public.courses enable row level security;
alter table public.materials_3d enable row level security;
alter table public.materials_laser enable row level security;
alter table public.pricing_settings enable row level security;
alter table public.shipping_zones enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.support_tickets enable row level security;
alter table public.ticket_messages enable row level security;
alter table public.portfolio_items enable row level security;
alter table public.promo_codes enable row level security;
alter table public.certificates enable row level security;
alter table public.site_settings enable row level security;
alter table public.audit_logs enable row level security;

-- PROFILES
create policy "Users view own profile or staff view all" on public.profiles
  for select using (id = auth.uid() or public.is_staff());
create policy "Users update own profile (not role)" on public.profiles
  for update using (id = auth.uid())
  with check (id = auth.uid() and role = (select role from public.profiles where id = auth.uid()));
create policy "Manager full control profiles" on public.profiles
  for all using (public.is_manager());

-- PUBLIC READ, MANAGER WRITE CATALOG TABLES
create policy "Public read active courses" on public.courses for select using (is_active or public.is_manager());
create policy "Manager write courses" on public.courses for all using (public.is_manager());

create policy "Public read materials_3d" on public.materials_3d for select using (is_active or public.is_manager());
create policy "Manager write materials_3d" on public.materials_3d for all using (public.is_manager());

create policy "Public read materials_laser" on public.materials_laser for select using (is_active or public.is_manager());
create policy "Manager write materials_laser" on public.materials_laser for all using (public.is_manager());

create policy "Public read pricing_settings" on public.pricing_settings for select using (true);
create policy "Manager write pricing_settings" on public.pricing_settings for all using (public.is_manager());

create policy "Public read shipping_zones" on public.shipping_zones for select using (is_active or public.is_manager());
create policy "Manager write shipping_zones" on public.shipping_zones for all using (public.is_manager());

create policy "Public read portfolio_items" on public.portfolio_items for select using (is_active or public.is_manager());
create policy "Manager write portfolio_items" on public.portfolio_items for all using (public.is_manager());

create policy "Public read active promos" on public.promo_codes for select using (is_active or public.is_manager());
create policy "Manager write promos" on public.promo_codes for all using (public.is_manager());

create policy "Public verify certificates" on public.certificates for select using (true);
create policy "Manager write certificates" on public.certificates for all using (public.is_manager());

create policy "Public read site_settings" on public.site_settings for select using (true);
create policy "Manager write site_settings" on public.site_settings for all using (public.is_manager());

-- ORDERS: Clients see own & create own; Admin can READ ONLY; Manager full control
create policy "Clients read own orders, staff read all" on public.orders
  for select using (user_id = auth.uid() or public.is_staff());
create policy "Authenticated users create own orders" on public.orders
  for insert with check (auth.uid() = user_id or user_id is null);
create policy "Only manager updates orders" on public.orders
  for update using (public.is_manager());
create policy "Only manager deletes orders" on public.orders
  for delete using (public.is_manager());

create policy "Read order_items via order ownership or staff" on public.order_items
  for select using (
    exists (
      select 1 from public.orders o
      where o.id = order_id and (o.user_id = auth.uid() or public.is_staff())
    )
  );
create policy "Insert order_items for own order" on public.order_items
  for insert with check (
    exists (
      select 1 from public.orders o
      where o.id = order_id and (o.user_id = auth.uid() or o.user_id is null)
    )
  );
create policy "Only manager modifies order_items" on public.order_items
  for update using (public.is_manager());
create policy "Only manager deletes order_items" on public.order_items
  for delete using (public.is_manager());

-- SUPPORT TICKETS & MESSAGES: Client owns theirs; Admin & Manager can read & reply!
create policy "Read own tickets or staff" on public.support_tickets
  for select using (user_id = auth.uid() or public.is_staff());
create policy "Anyone can open a support ticket" on public.support_tickets
  for insert with check (user_id = auth.uid() or user_id is null);
create policy "Staff update ticket status" on public.support_tickets
  for update using (public.is_staff());
create policy "Only manager deletes tickets" on public.support_tickets
  for delete using (public.is_manager());

create policy "Read messages in own ticket or staff" on public.ticket_messages
  for select using (
    exists (
      select 1 from public.support_tickets t
      where t.id = ticket_id and (t.user_id = auth.uid() or public.is_staff())
    )
  );
create policy "Insert message in own ticket or staff" on public.ticket_messages
  for insert with check (
    public.is_staff() or exists (
      select 1 from public.support_tickets t
      where t.id = ticket_id and (t.user_id = auth.uid() or t.user_id is null)
    )
  );

-- AUDIT LOGS: Manager only
create policy "Only manager reads audit logs" on public.audit_logs
  for select using (public.is_manager());
create policy "Manager inserts audit logs" on public.audit_logs
  for insert with check (public.is_manager());

-- ============================================================================
-- STORAGE BUCKETS
-- ============================================================================
insert into storage.buckets (id, name, public) values ('design-files', 'design-files', false)
  on conflict (id) do nothing;
insert into storage.buckets (id, name, public) values ('payment-receipts', 'payment-receipts', false)
  on conflict (id) do nothing;
insert into storage.buckets (id, name, public) values ('site-media', 'site-media', true)
  on conflict (id) do nothing;

create policy "Public view site-media" on storage.objects
  for select using (bucket_id = 'site-media');
create policy "Manager upload site-media" on storage.objects
  for all using (bucket_id = 'site-media' and public.is_manager());
create policy "Upload design-files" on storage.objects
  for insert with check (bucket_id = 'design-files');
create policy "Staff view design-files" on storage.objects
  for select using (bucket_id = 'design-files' and (public.is_staff() or auth.uid()::text = (storage.foldername(name))[1]));
create policy "Upload payment-receipts" on storage.objects
  for insert with check (bucket_id = 'payment-receipts');
create policy "Staff view payment-receipts" on storage.objects
  for select using (bucket_id = 'payment-receipts' and (public.is_staff() or auth.uid()::text = (storage.foldername(name))[1]));

-- ============================================================================
-- REALTIME
-- ============================================================================
alter publication supabase_realtime add table public.orders;
alter publication supabase_realtime add table public.support_tickets;
alter publication supabase_realtime add table public.ticket_messages;
alter publication supabase_realtime add table public.courses;
alter publication supabase_realtime add table public.materials_3d;
alter publication supabase_realtime add table public.materials_laser;
alter publication supabase_realtime add table public.pricing_settings;
alter publication supabase_realtime add table public.site_settings;

-- ============================================================================
-- SEED DATA
-- ============================================================================
insert into public.pricing_settings (id) values (1) on conflict (id) do nothing;
insert into public.site_settings (id) values (1) on conflict (id) do nothing;

insert into public.materials_3d (name, name_ar, density_g_cm3, price_per_gram, description_ar, description_en, sort_order)
values
  ('PLA+', 'PLA+ (قياسي للمجسمات)', 1.24, 1.80, 'ممتاز للنماذج الأولية والأشكال الهندسية والمشاريع الطلابية.', 'Great for prototypes, enclosures, and student projects.', 1),
  ('PETG', 'PETG (قوي ومقاوم)', 1.27, 2.30, 'تحمل أعلى للحرارة والصدمات ومناسب للأجزاء الميكانيكية.', 'Higher heat and impact resistance for mechanical parts.', 2),
  ('ABS', 'ABS (صناعي وحراري)', 1.04, 2.60, 'خفيف ومتين ومناسب للهياكل والأجزاء المعرضة للحرارة.', 'Lightweight and tough for rugged housings.', 3),
  ('TPU', 'TPU (مرن)', 1.21, 3.20, 'خامة مرنة تشبه المطاط للجوانيات والعجلات والحماية.', 'Flexible rubber-like material for bumpers and wheels.', 4)
on conflict do nothing;

insert into public.materials_laser (name_ar, name_en, category, thickness_mm, price_per_minute, material_cost_per_cm2, cut_speed_mm_per_min, engrave_price_per_cm2, sort_order)
values
  ('خشب MDF - 3 مم', 'MDF Wood - 3mm', 'wood', 3, 7, 0.03, 550, 0.30, 1),
  ('خشب MDF - 6 مم', 'MDF Wood - 6mm', 'wood', 6, 10, 0.06, 350, 0.30, 2),
  ('خشب أبلكاش - 4 مم', 'Plywood - 4mm', 'wood', 4, 8.5, 0.05, 450, 0.32, 3),
  ('أكريليك شفاف - 3 مم', 'Clear Acrylic - 3mm', 'acrylic', 3, 9, 0.09, 480, 0.40, 4),
  ('أكريليك أسود/ملون - 3 مم', 'Colored Acrylic - 3mm', 'acrylic', 3, 9.5, 0.11, 460, 0.42, 5),
  ('أكريليك شفاف - 5 مم', 'Clear Acrylic - 5mm', 'acrylic', 5, 13, 0.15, 320, 0.45, 6)
on conflict do nothing;

insert into public.shipping_zones (name_ar, name_en, price, eta_ar, eta_en)
values
  ('القاهرة والجيزة', 'Cairo & Giza', 55, '1-2 يوم عمل', '1-2 business days'),
  ('الإسكندرية والدلتا', 'Alexandria & Delta', 65, '2-3 أيام عمل', '2-3 business days'),
  ('الصعيد والمحافظات الأخرى', 'Upper Egypt & Other Govs', 80, '3-5 أيام عمل', '3-5 business days')
on conflict do nothing;

insert into public.promo_codes (code, discount_percent, max_discount, min_order, is_active)
values
  ('BOTRIX10', 10, 200, 100, true),
  ('STUDENT15', 15, 300, 300, true)
on conflict (code) do nothing;

insert into public.certificates (code, student_name, course_title_ar, course_title_en, issued_at, grade, is_valid)
values
  ('BTX-2026-001', 'Ahmed Mohamed Ali', 'دبلومة Arduino والأنظمة المدمجة', 'Arduino & Embedded Systems Diploma', '2026-09-15', 'A+ (98%)', true),
  ('BTX-2026-002', 'Mariam Hassan', 'تطوير الروبوتات الأرضية UGV', 'UGV Robotics Engineering', '2026-10-20', 'A (94%)', true)
on conflict (code) do nothing;

-- After creating your first user account in Supabase Auth, promote them to manager with:
-- update public.profiles set role = 'manager' where email = 'your-email@domain.com';
-- And promote your admin user with:
-- update public.profiles set role = 'admin' where email = 'admin-email@domain.com';
