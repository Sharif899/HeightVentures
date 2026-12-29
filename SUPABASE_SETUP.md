# Height Ventures Supabase Setup

Phase 3 adds a real Supabase backend: PostgreSQL database, Supabase Auth,
Supabase Storage for product images, Row Level Security, a protected admin
dashboard, inventory and order management.

Nothing in this repository contains real credentials. Follow these steps once,
as the business owner. Never paste a service role key into chat, GitHub or
frontend code. This application does not need a service role key at all: order
creation and stock deduction run through security definer database functions,
and admin writes run as the signed in admin under Row Level Security.

## 1. Create the Supabase project

1. Go to https://supabase.com and sign in with the business owner account.
2. Click **New project**, choose the free plan, name it `heightventures`,
   set a strong database password and keep it in a password manager.
3. Pick the region closest to Nigeria, then wait for the project to finish
   provisioning.

## 2. Find the project URL and public anon key

1. In the Supabase dashboard open **Project Settings, API**.
2. Copy the **Project URL**. This is `NEXT_PUBLIC_SUPABASE_URL`.
3. Copy the **anon public** key, also called the publishable key in newer
   dashboards. This is `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
4. Do not copy the `service_role` key anywhere. The website never uses it.

## 3. Configure environment variables locally

```bash
cp .env.example .env.local
```

Fill in `.env.local`:

```bash
NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-public-key
```

`.env.local` is gitignored. Never commit it.

## 4. Configure environment variables in Vercel

1. Open https://vercel.com, project `heightventures`.
2. Go to **Settings, Environment Variables**.
3. Add `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` for
   Production and Preview.
4. Redeploy the project so the new variables take effect.

## 5. Run the database migration

Option A, SQL editor, simplest:

1. In Supabase open **SQL Editor, New query**.
2. Paste the whole of `supabase/migrations/202612290001_phase3_backend.sql`
   and click **Run**. It creates all tables, indexes, Row Level Security
   policies, the `product-images` storage bucket with its policies, and the
   `create_order`, `update_order_status`, `update_payment_status` and
   `adjust_stock` functions.
3. Then paste and run `supabase/seed.sql`. It adds only the standard category
   names. No products, prices or stock are invented.

Option B, Supabase CLI:

```bash
supabase link --project-ref your-project-ref
supabase db push
```

then run `supabase/seed.sql` in the SQL editor.

## 6. Product image storage bucket

The migration already creates the public `product-images` bucket with a 5 MB
limit, JPEG, PNG, WebP and AVIF only, public read, and admin only insert,
update and delete. Verify it under **Storage** in the Supabase dashboard. If
your project blocks bucket creation from SQL, create it manually with exactly
those settings, then re-run the storage policy section of the migration.

## 7. Create the first administrator account securely

There is no public admin registration page, by design.

1. In Supabase open **Authentication, Users, Add user, Create new user**.
2. Enter the owner email and a strong password. Tick auto confirm if offered.
3. Copy the new user UUID from the users list.
4. In **SQL Editor**, run this once, with the real UUID and email:

```sql
insert into public.admin_profiles (user_id, email, role, active)
values ('PASTE-OWNER-USER-UUID', 'owner@example.com', 'admin', true)
on conflict (user_id) do update set role = 'admin', active = true;
```

5. Also open **Authentication, Providers, Email** and disable public sign ups
   if the dashboard offers that switch, so strangers cannot create accounts.

To add another admin later, repeat steps 1 to 4 for that person. To remove
admin access, set `active = false` on their `admin_profiles` row.

## 8. Test the admin dashboard

1. Open https://heightventures.vercel.app/admin/login and sign in with the
   owner email and password.
2. The dashboard should show real counts, all zero at first, with honest empty
   states. No fake revenue is ever displayed.
3. Add a category if needed, then add a product with real packaging, prices
   and stock, and upload a product image.
4. Open the shop. The real product replaces the demonstration catalogue.
5. Place a test order through checkout. It appears under Admin, Orders as
   Awaiting Confirmation, and WhatsApp opens with the order number.
6. Confirm the order in the dashboard and check stock reduced once in
   Admin, Inventory. Cancel a confirmed test order and check stock restored.

## 9. Verify Row Level Security is working

1. In Supabase open **Authentication, Policies**. Every public table shows
   RLS enabled with the policies from the migration.
2. Sign out, then try to open `/admin`. You are redirected to the login page.
3. Create a second ordinary Auth user without an `admin_profiles` row and sign
   in with it. The dashboard shows Access Denied.
4. In the SQL editor, these checks should behave as described:

```sql
-- Public catalogue read works for active rows only.
select count(*) from public.products where active = true and archived_at is null;
-- Admin only tables return rows only for an authorised admin session.
select count(*) from public.orders;
```

5. Confirm no `service_role` key exists in Vercel environment variables, in
   `.env.local`, or anywhere in this repository.

## What happens before setup is complete

Until the two environment variables are set, the shop shows the clearly
labelled demonstration catalogue with illustrative prices, checkout hands off
to WhatsApp without claiming an order number, and `/admin` shows an honest
backend not connected state. Once Supabase is configured, the shop reads real
active products, checkout creates a real order record before opening WhatsApp,
and the admin dashboard manages products, stock and orders.
