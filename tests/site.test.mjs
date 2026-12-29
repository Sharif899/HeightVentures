import test from "node:test"; import assert from "node:assert/strict"; import fs from "node:fs";
const read=p=>fs.readFileSync(new URL("../"+p,import.meta.url),"utf8");
test("real config only",()=>{const s=read("config/site.ts");assert.match(s,/2348062783258/);assert.match(s,/Osogbo/);assert.doesNotMatch(s,/example\.com|123456/);});
test("demo data labelled illustrative",()=>{assert.match(read("data/demo.ts"),/Illustrative demonstration data/);assert.match(read("lib/storefront.ts"),/illustrative prices/i);});
test("all routes exist",()=>{for(const r of ["","shop/","categories/","about/","contact/","faq/","delivery/","privacy/","terms/"])assert.ok(fs.existsSync(new URL(`../app/${r}page.tsx`,import.meta.url)),r);});
test("no fake newsletter success",()=>{const s=read("components/ui/Newsletter.tsx");assert.match(s,/not connected yet/);assert.doesNotMatch(s,/successfully subscribed/i);});
test("no secrets or service role",()=>{for(const f of [".env.example","lib/supabase/config.ts","lib/supabase/server.ts","lib/supabase/client.ts"])assert.doesNotMatch(read(f),/SUPABASE_SERVICE_ROLE_KEY\s*=\s*\S|sbp_|sk-/);});
test("homepage sections present",()=>{const s=read("app/page.tsx");for(const x of ["Hero","Categories","Featured","Promo","Why","AboutBand","Wholesale","NewsletterBand"])assert.match(s,new RegExp(x));});
