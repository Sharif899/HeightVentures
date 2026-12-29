-- Height Ventures Phase 3: Supabase backend, admin, inventory and orders.
-- Money is stored as integer kobo (bigint). Never use floating point for prices.
-- Run in Supabase SQL editor or via supabase db push. See SUPABASE_SETUP.md.

create extension if not exists pgcrypto;

-- ---------- Tables ----------
create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(trim(name)) >= 2),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  description text not null default '',
  image text not null default '',
  active boolean not null default true,
  display_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(trim(name)) >= 2),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  description text not null default '',
  keywords text[] not null default '{}',
  category_id uuid not null references public.categories(id) on delete restrict,
  image_url text not null default '',
  gallery_images text[] not null default '{}',
  active boolean not null default true,
  featured boolean not null default false,
  best_seller boolean not null default false,
  archived_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.product_variants (
  id uuid primary key default gen_random_uuid(),
  product_id uuid not null references public.products(id) on delete cascade,
  packaging_label text not null check (char_length(trim(packaging_label)) >= 1),
  weight_value numeric(12,3),
  weight_unit text check (weight_unit is null or weight_unit in ('g','kg','carton','pack')),
  retail_price_kobo bigint not null check (retail_price_kobo >= 0),
  original_price_kobo bigint check (original_price_kobo is null or original_price_kobo >= 0),
  stock_quantity integer not null default 0 check (stock_quantity >= 0),
  low_stock_threshold integer not null default 5 check (low_stock_threshold >= 0),
  sku text unique,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (product_id, packaging_label)
);

-- Wholesale prices live apart so public catalogue reads can never expose them.
create table if not exists public.product_variant_wholesale (
  variant_id uuid primary key references public.product_variants(id) on delete cascade,
  wholesale_price_kobo bigint not null check (wholesale_price_kobo >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.admin_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  role text not null default 'admin' check (role in ('admin')),
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number text not null unique,
  idempotency_key text not null unique check (char_length(idempotency_key) between 16 and 128),
  customer_name text not null check (char_length(trim(customer_name)) >= 2),
  customer_phone text not null,
  delivery_address text not null check (char_length(trim(delivery_address)) >= 5),
  delivery_area text not null check (char_length(trim(delivery_area)) >= 2),
  additional_instructions text not null default '',
  subtotal_kobo bigint not null check (subtotal_kobo >= 0),
  delivery_fee_kobo bigint check (delivery_fee_kobo is null or delivery_fee_kobo >= 0),
  total_kobo bigint check (total_kobo is null or total_kobo >= 0),
  order_status text not null default 'awaiting_confirmation' check (order_status in
    ('awaiting_confirmation','confirmed','processing','ready_for_dispatch','out_for_delivery','completed','cancelled')),
  payment_status text not null default 'unpaid' check (payment_status in
    ('unpaid','payment_pending','partially_paid','paid','refunded')),
  payment_method text not null default '',
  stock_deducted_at timestamptz,
  whatsapp_handoff_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  variant_id uuid references public.product_variants(id) on delete set null,
  product_name_snapshot text not null,
  packaging_snapshot text not null,
  quantity integer not null check (quantity > 0 and quantity <= 999),
  unit_price_kobo_snapshot bigint not null check (unit_price_kobo_snapshot >= 0),
  line_total_kobo bigint not null check (line_total_kobo >= 0),
  created_at timestamptz not null default now()
);

create table if not exists public.stock_adjustments (
  id uuid primary key default gen_random_uuid(),
  variant_id uuid not null references public.product_variants(id) on delete cascade,
  previous_quantity integer not null check (previous_quantity >= 0),
  new_quantity integer not null check (new_quantity >= 0),
  adjustment_amount integer not null,
  reason text not null default '',
  admin_user_id uuid references auth.users(id) on delete set null,
  order_id uuid references public.orders(id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.order_status_history (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  field text not null check (field in ('order_status','payment_status')),
  previous_value text,
  new_value text not null,
  admin_user_id uuid references auth.users(id) on delete set null,
  note text not null default '',
  created_at timestamptz not null default now()
);

create sequence if not exists public.order_number_seq;
create index if not exists products_category_idx on public.products(category_id);
create index if not exists products_active_idx on public.products(active) where archived_at is null;
create index if not exists variants_product_idx on public.product_variants(product_id);
create index if not exists variants_low_stock_idx on public.product_variants(stock_quantity, low_stock_threshold);
create index if not exists orders_status_idx on public.orders(order_status, created_at desc);
create index if not exists order_items_order_idx on public.order_items(order_id);
create index if not exists stock_adj_variant_idx on public.stock_adjustments(variant_id, created_at desc);
create index if not exists order_history_order_idx on public.order_status_history(order_id, created_at);

-- updated_at maintenance
create or replace function public.set_updated_at() returns trigger
language plpgsql as $$ begin new.updated_at = now(); return new; end $$;
do $$ declare t text; begin
  foreach t in array array['categories','products','product_variants','admin_profiles','orders'] loop
    execute format('drop trigger if exists set_updated_at on public.%I', t);
    execute format('create trigger set_updated_at before update on public.%I for each row execute function public.set_updated_at()', t);
  end loop;
end $$;

-- ---------- Admin check (never trust a browser supplied role) ----------
create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.admin_profiles
    where user_id = auth.uid() and role = 'admin' and active = true
  );
$$;
revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to anon, authenticated;

-- ---------- Row Level Security ----------
alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.product_variants enable row level security;
alter table public.product_variant_wholesale enable row level security;
alter table public.admin_profiles enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.stock_adjustments enable row level security;
alter table public.order_status_history enable row level security;

-- Public read: active catalogue only.
drop policy if exists categories_public_read on public.categories;
create policy categories_public_read on public.categories for select to anon, authenticated using (active = true);
drop policy if exists categories_admin_all on public.categories;
create policy categories_admin_all on public.categories for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists products_public_read on public.products;
create policy products_public_read on public.products for select to anon, authenticated
  using (active = true and archived_at is null);
drop policy if exists products_admin_all on public.products;
create policy products_admin_all on public.products for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists variants_public_read on public.product_variants;
create policy variants_public_read on public.product_variants for select to anon, authenticated using (active = true);
drop policy if exists variants_admin_all on public.product_variants;
create policy variants_admin_all on public.product_variants for all to authenticated using (public.is_admin()) with check (public.is_admin());

drop policy if exists variant_wholesale_admin_all on public.product_variant_wholesale;
create policy variant_wholesale_admin_all on public.product_variant_wholesale for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- Admin profiles: a user may read only their own row; only admins manage profiles.
drop policy if exists admin_profiles_own_read on public.admin_profiles;
create policy admin_profiles_own_read on public.admin_profiles for select to authenticated using (user_id = auth.uid());
drop policy if exists admin_profiles_admin_all on public.admin_profiles;
create policy admin_profiles_admin_all on public.admin_profiles for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- Orders and private records: admin only. Customers have no direct table access.
-- Order creation happens only through the create_order RPC below.
drop policy if exists orders_admin_all on public.orders;
create policy orders_admin_all on public.orders for all to authenticated using (public.is_admin()) with check (public.is_admin());
drop policy if exists order_items_admin_all on public.order_items;
create policy order_items_admin_all on public.order_items for all to authenticated using (public.is_admin()) with check (public.is_admin());
drop policy if exists stock_adj_admin_all on public.stock_adjustments;
create policy stock_adj_admin_all on public.stock_adjustments for all to authenticated using (public.is_admin()) with check (public.is_admin());
drop policy if exists order_history_admin_all on public.order_status_history;
create policy order_history_admin_all on public.order_status_history for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- ---------- Storage: product images ----------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('product-images', 'product-images', true, 5242880, array['image/jpeg','image/png','image/webp','image/avif'])
on conflict (id) do update set public = true, file_size_limit = 5242880,
  allowed_mime_types = array['image/jpeg','image/png','image/webp','image/avif'];

drop policy if exists product_images_public_read on storage.objects;
create policy product_images_public_read on storage.objects for select to anon, authenticated
  using (bucket_id = 'product-images');
drop policy if exists product_images_admin_insert on storage.objects;
create policy product_images_admin_insert on storage.objects for insert to authenticated
  with check (bucket_id = 'product-images' and public.is_admin());
drop policy if exists product_images_admin_update on storage.objects;
create policy product_images_admin_update on storage.objects for update to authenticated
  using (bucket_id = 'product-images' and public.is_admin())
  with check (bucket_id = 'product-images' and public.is_admin());
drop policy if exists product_images_admin_delete on storage.objects;
create policy product_images_admin_delete on storage.objects for delete to authenticated
  using (bucket_id = 'product-images' and public.is_admin());

-- ---------- Order creation RPC (server recalculation, idempotent) ----------
-- Browser sends only variant ids + quantities. Prices, names, availability and
-- stock are read from the database here. Stock is checked, never deducted here.
create or replace function public.create_order(
  p_idempotency_key text,
  p_customer_name text,
  p_customer_phone text,
  p_delivery_address text,
  p_delivery_area text,
  p_additional_instructions text,
  p_items jsonb
) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_existing public.orders%rowtype;
  v_order public.orders%rowtype;
  v_item jsonb;
  v_variant public.product_variants%rowtype;
  v_product public.products%rowtype;
  v_qty integer;
  v_subtotal bigint := 0;
  v_lines jsonb := '[]'::jsonb;
  v_count integer := 0;
begin
  if p_idempotency_key is null or char_length(p_idempotency_key) < 16 then
    raise exception 'Invalid idempotency key' using errcode = '22023';
  end if;
  select * into v_existing from public.orders where idempotency_key = p_idempotency_key;
  if found then
    return jsonb_build_object('order_id', v_existing.id, 'order_number', v_existing.order_number,
      'subtotal_kobo', v_existing.subtotal_kobo, 'duplicate', true,
      'items', (select coalesce(jsonb_agg(jsonb_build_object(
        'product_name', product_name_snapshot, 'packaging', packaging_snapshot,
        'quantity', quantity, 'unit_price_kobo', unit_price_kobo_snapshot,
        'line_total_kobo', line_total_kobo) order by created_at), '[]'::jsonb)
        from public.order_items where order_id = v_existing.id));
  end if;
  if char_length(trim(coalesce(p_customer_name,''))) < 2 then raise exception 'Customer name is required' using errcode='22023'; end if;
  if char_length(regexp_replace(coalesce(p_customer_phone,''), '\D', '', 'g')) not between 10 and 15 then
    raise exception 'A valid phone number is required' using errcode='22023'; end if;
  if char_length(trim(coalesce(p_delivery_address,''))) < 5 then raise exception 'Delivery address is required' using errcode='22023'; end if;
  if char_length(trim(coalesce(p_delivery_area,''))) < 2 then raise exception 'Delivery area is required' using errcode='22023'; end if;
  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 or jsonb_array_length(p_items) > 100 then
    raise exception 'Order must contain between 1 and 100 items' using errcode='22023';
  end if;

  if (select count(*) from public.orders
      where customer_phone = trim(p_customer_phone) and created_at > now() - interval '1 hour') >= 5 then
    raise exception 'Too many orders from this phone number. Please wait or contact Height Ventures on WhatsApp.' using errcode='22023';
  end if;

  -- Validate every line and lock variant rows before creating anything.
  -- Duplicate variant lines are aggregated first so stock cannot be bypassed.
  for v_item in
    select jsonb_build_object('variant_id', variant_id, 'quantity', sum(quantity)) from (
      select (e->>'variant_id') as variant_id, (e->>'quantity')::integer as quantity
      from jsonb_array_elements(p_items) e
    ) grouped group by variant_id
  loop
    v_qty := (v_item->>'quantity')::integer;
    if v_qty is null or v_qty <= 0 or v_qty > 999 then
      raise exception 'Invalid quantity' using errcode='22023';
    end if;
    select * into v_variant from public.product_variants
      where id = (v_item->>'variant_id')::uuid for update;
    if not found or not v_variant.active then
      raise exception 'A selected packaging option is unavailable' using errcode='22023';
    end if;
    select * into v_product from public.products where id = v_variant.product_id;
    if not found or not v_product.active or v_product.archived_at is not null then
      raise exception 'A selected product is unavailable' using errcode='22023';
    end if;
    if v_variant.stock_quantity < v_qty then
      raise exception 'Insufficient stock for % (%)', v_product.name, v_variant.packaging_label using errcode='22023';
    end if;
    v_subtotal := v_subtotal + (v_variant.retail_price_kobo * v_qty);
    v_count := v_count + v_qty;
    v_lines := v_lines || jsonb_build_object(
      'product_id', v_product.id, 'variant_id', v_variant.id,
      'product_name', v_product.name, 'packaging', v_variant.packaging_label,
      'quantity', v_qty, 'unit_price_kobo', v_variant.retail_price_kobo,
      'line_total_kobo', v_variant.retail_price_kobo * v_qty);
  end loop;

  insert into public.orders (order_number, idempotency_key, customer_name, customer_phone,
    delivery_address, delivery_area, additional_instructions, subtotal_kobo,
    delivery_fee_kobo, total_kobo, order_status, payment_status, whatsapp_handoff_at)
  values ('HV-' || to_char(now(), 'YYYYMMDD') || '-' || lpad(nextval('public.order_number_seq')::text, 6, '0'),
    p_idempotency_key, trim(p_customer_name), trim(p_customer_phone), trim(p_delivery_address),
    trim(p_delivery_area), coalesce(trim(p_additional_instructions),''), v_subtotal,
    null, null, 'awaiting_confirmation', 'unpaid', now())
  returning * into v_order;

  insert into public.order_items (order_id, product_id, variant_id, product_name_snapshot,
    packaging_snapshot, quantity, unit_price_kobo_snapshot, line_total_kobo)
  select v_order.id, (l->>'product_id')::uuid, (l->>'variant_id')::uuid, l->>'product_name',
    l->>'packaging', (l->>'quantity')::integer, (l->>'unit_price_kobo')::bigint, (l->>'line_total_kobo')::bigint
  from jsonb_array_elements(v_lines) l;

  insert into public.order_status_history (order_id, field, previous_value, new_value, note)
  values (v_order.id, 'order_status', null, 'awaiting_confirmation', 'Order created, WhatsApp handoff prepared');

  return jsonb_build_object('order_id', v_order.id, 'order_number', v_order.order_number,
    'subtotal_kobo', v_subtotal, 'item_count', v_count, 'duplicate', false, 'items', v_lines);
exception when unique_violation then
  -- Concurrent duplicate submission: return the order that won the race.
  select * into v_existing from public.orders where idempotency_key = p_idempotency_key;
  return jsonb_build_object('order_id', v_existing.id, 'order_number', v_existing.order_number,
    'subtotal_kobo', v_existing.subtotal_kobo, 'duplicate', true, 'items', '[]'::jsonb);
end $$;
revoke all on function public.create_order(text,text,text,text,text,text,jsonb) from public;
grant execute on function public.create_order(text,text,text,text,text,text,jsonb) to anon, authenticated;

-- ---------- Admin order status + atomic stock deduction on confirmation ----------
create or replace function public.update_order_status(p_order_id uuid, p_new_status text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare v_order public.orders%rowtype; v_item record; v_prev integer;
begin
  if not public.is_admin() then raise exception 'Not authorised' using errcode='42501'; end if;
  if p_new_status not in ('awaiting_confirmation','confirmed','processing','ready_for_dispatch','out_for_delivery','completed','cancelled') then
    raise exception 'Invalid order status' using errcode='22023';
  end if;
  select * into v_order from public.orders where id = p_order_id for update;
  if not found then raise exception 'Order not found' using errcode='22023'; end if;
  if v_order.order_status = p_new_status then
    return jsonb_build_object('order_id', v_order.id, 'order_status', v_order.order_status, 'unchanged', true);
  end if;

  -- Deduct stock exactly once, atomically, when first confirmed (or moved past it).
  if p_new_status in ('confirmed','processing','ready_for_dispatch','out_for_delivery','completed')
     and v_order.stock_deducted_at is null then
    for v_item in select * from public.order_items where order_id = p_order_id loop
      if v_item.variant_id is null then continue; end if;
      select stock_quantity into v_prev from public.product_variants where id = v_item.variant_id for update;
      if v_prev is null or v_prev < v_item.quantity then
        raise exception 'Insufficient stock to confirm order for %', v_item.product_name_snapshot using errcode='22023';
      end if;
      update public.product_variants set stock_quantity = stock_quantity - v_item.quantity where id = v_item.variant_id;
      insert into public.stock_adjustments (variant_id, previous_quantity, new_quantity, adjustment_amount, reason, admin_user_id, order_id)
      values (v_item.variant_id, v_prev, v_prev - v_item.quantity, -v_item.quantity,
        'Stock deducted on order confirmation ' || v_order.order_number, auth.uid(), p_order_id);
    end loop;
    update public.orders set stock_deducted_at = now() where id = p_order_id;
  end if;

  -- Restock exactly once when a deducted order is cancelled.
  if p_new_status = 'cancelled' and v_order.stock_deducted_at is not null then
    for v_item in select * from public.order_items where order_id = p_order_id loop
      if v_item.variant_id is null then continue; end if;
      select stock_quantity into v_prev from public.product_variants where id = v_item.variant_id for update;
      update public.product_variants set stock_quantity = stock_quantity + v_item.quantity where id = v_item.variant_id;
      insert into public.stock_adjustments (variant_id, previous_quantity, new_quantity, adjustment_amount, reason, admin_user_id, order_id)
      values (v_item.variant_id, v_prev, v_prev + v_item.quantity, v_item.quantity,
        'Stock restored on order cancellation ' || v_order.order_number, auth.uid(), p_order_id);
    end loop;
    update public.orders set stock_deducted_at = null where id = p_order_id;
  end if;

  update public.orders set order_status = p_new_status where id = p_order_id;
  insert into public.order_status_history (order_id, field, previous_value, new_value, admin_user_id)
  values (p_order_id, 'order_status', v_order.order_status, p_new_status, auth.uid());
  return jsonb_build_object('order_id', p_order_id, 'order_status', p_new_status, 'unchanged', false);
end $$;
revoke all on function public.update_order_status(uuid,text) from public;
grant execute on function public.update_order_status(uuid,text) to authenticated;

create or replace function public.update_payment_status(p_order_id uuid, p_new_status text, p_payment_method text default '')
returns jsonb language plpgsql security definer set search_path = public as $$
declare v_order public.orders%rowtype;
begin
  if not public.is_admin() then raise exception 'Not authorised' using errcode='42501'; end if;
  if p_new_status not in ('unpaid','payment_pending','partially_paid','paid','refunded') then
    raise exception 'Invalid payment status' using errcode='22023';
  end if;
  select * into v_order from public.orders where id = p_order_id for update;
  if not found then raise exception 'Order not found' using errcode='22023'; end if;
  update public.orders set payment_status = p_new_status,
    payment_method = case when coalesce(trim(p_payment_method),'') <> '' then trim(p_payment_method) else payment_method end
  where id = p_order_id;
  insert into public.order_status_history (order_id, field, previous_value, new_value, admin_user_id)
  values (p_order_id, 'payment_status', v_order.payment_status, p_new_status, auth.uid());
  return jsonb_build_object('order_id', p_order_id, 'payment_status', p_new_status);
end $$;
revoke all on function public.update_payment_status(uuid,text,text) from public;
grant execute on function public.update_payment_status(uuid,text,text) to authenticated;

-- ---------- Inventory adjustment with audit ----------
create or replace function public.adjust_stock(p_variant_id uuid, p_new_quantity integer, p_reason text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare v_prev integer;
begin
  if not public.is_admin() then raise exception 'Not authorised' using errcode='42501'; end if;
  if p_new_quantity is null or p_new_quantity < 0 then
    raise exception 'Stock quantity cannot be negative' using errcode='22023';
  end if;
  select stock_quantity into v_prev from public.product_variants where id = p_variant_id for update;
  if not found then raise exception 'Variant not found' using errcode='22023'; end if;
  update public.product_variants set stock_quantity = p_new_quantity where id = p_variant_id;
  insert into public.stock_adjustments (variant_id, previous_quantity, new_quantity, adjustment_amount, reason, admin_user_id)
  values (p_variant_id, v_prev, p_new_quantity, p_new_quantity - v_prev, coalesce(trim(p_reason),''), auth.uid());
  return jsonb_build_object('variant_id', p_variant_id, 'previous_quantity', v_prev, 'new_quantity', p_new_quantity);
end $$;
revoke all on function public.adjust_stock(uuid,integer,text) from public;
grant execute on function public.adjust_stock(uuid,integer,text) to authenticated;
