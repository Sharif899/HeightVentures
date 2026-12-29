# Height Ventures

Multi page frozen foods store for Osogbo. Separate Home, Shop, Product, Cart, Checkout, About, Contact and Admin pages with cart, WhatsApp checkout and a secure owner admin panel.

![Height Ventures cover](assets/cover.webp)

## What works

Customers browse the shop with search, categories, sorting and availability filter, open a product page, choose quantity, add to cart, edit or remove cart items, then checkout with full name, phone, delivery in Osogbo or pickup choice, delivery address and note. The order summary shows items, quantities, prices and total, and Order on WhatsApp sends the full order to WhatsApp 0806 278 3258. Delivery fee is confirmed on WhatsApp before payment.

Owner admin at /admin can add items with image upload, edit items, update price, mark available or out of stock, remove items, export catalogue JSON, import catalogue JSON and edit shop location, opening hours, about text and delivery note. Admin page includes orders guidance for confirming WhatsApp orders. Changes save in private Vercel Blob storage and show for every customer.

Seed catalogue has 14 real starting items. Seed prices are starting prices for the owner to check and update in admin before taking orders. They are not claimed as confirmed business prices.

## Security

No admin username or password is in frontend code or this repository. Owner credentials are stored server side in private storage with a scrypt password hash. Sessions use a signed httpOnly Secure SameSite Strict cookie with 8 hour expiry. Login has rate limiting and lockout after 5 failed attempts for 15 minutes. Admin writes require same origin and a custom header for CSRF protection. Inputs are validated, output is escaped, image uploads check type by file signature and size under 2 MB, and security headers are set in vercel.json. Changing username or password rotates the session version so old sessions stop working.

WhatsApp contact 0806 278 3258 is locked. It is not editable from the public website or admin settings, and admin shop details and product text reject phone numbers, email addresses and links so nobody can redirect customers to another contact. Only the owner can change it through the HEIGHT_WHATSAPP_NUMBER server environment variable in Vercel followed by a redeploy, or through a code deployment. Checkout and contact messages pass a server check with honeypot, timing check, rate limiting, input validation and server side order total rebuilding before an official wa.me link is returned. Admin changes are written to a private hash chained audit log.

## Owner setup handover

The owner sets credentials himself. Never send username, password or setup code in chat.

1. In Vercel project HeightVentures, confirm private Blob storage is connected so BLOB_READ_WRITE_TOKEN exists.
2. In Vercel Settings Environment Variables, confirm HEIGHT_WHATSAPP_NUMBER is 2348062783258. Add SESSION_SECRET with a long random value of at least 32 characters. Add SETUP_TOKEN with a private setup code of at least 16 characters that only the owner knows.
3. Redeploy the project after adding environment variables.
4. Open the live site, open /admin, enter the setup code, choose username and a password of at least 12 characters, then create the owner account.
5. Delete SETUP_TOKEN from Vercel environment variables and redeploy. Setup then stays closed because the owner account exists.
6. In admin, check every seed price, update prices, upload real item photos and remove any item not sold.

## Run and test

npm install
npm test
SESSION_SECRET=local-secret-local-secret-local-123 SETUP_TOKEN=local-setup-code-123 npm start

Local development without Blob uses memory storage only. Production refuses admin writes until private Blob storage is connected.

## Limits

Catalogue writes are whole catalogue saves in Blob storage, right for one owner shop. Heavy multi admin editing at the same second can overwrite, so a database with row locking is the next step if many staff manage stock together. Rate limiting also has an in memory layer per server instance, with persisted account lockout for failed passwords. WhatsApp checkout opens WhatsApp with the order text. Payment and delivery confirmation happen in that chat.
