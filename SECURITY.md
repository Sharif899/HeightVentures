# Height Ventures security and recovery

## Owner MFA (do this personally)
1. Sign in to Supabase as the project owner.
2. Open account security settings and enable authenticator-app MFA; store recovery codes offline.
3. Enable MFA on GitHub (Sharif899) and Vercel accounts too.
4. The shop admin login uses Supabase Auth; keep the owner password unique and never share it in chat.

## Backups and recovery
- Supabase Free plan: check Database > Backups in the Supabase dashboard; daily backups depend on plan. Before risky changes, export the database (pg_dump via Supabase CLI or dashboard) and download product-images storage.
- Keep migrations in supabase/migrations and seed.sql in GitHub; restore by creating a new Supabase project, applying migrations and seed, restoring data, then updating Vercel NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY and redeploying.
- Test recovery on a separate project before relying on it. Never restore over production without owner approval.

## Rate limiting
- Supabase Auth has built-in rate limits for sign-in and email; review Authentication > Rate Limits in the dashboard and keep defaults or stricter.
- Checkout order creation is via the create_order database function with server-side pricing and idempotency; monitor orders for abuse. Add a CAPTCHA/turnstile and per-phone throttling before high-volume marketing if abuse appears.
- Vercel provides platform DDoS mitigation; enable Vercel Firewall rules if attacks occur.

## Access
- Admin is direct URL only (/admin). Public pages must not link to admin.
- Only rows in admin_profiles with active=true are admins. Remove inactive staff promptly.
- Never expose the Supabase service-role/secret key in the browser, GitHub or chat.
