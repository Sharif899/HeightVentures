import { Hero, Categories, Featured, Promo, Why, AboutBand, Wholesale, NewsletterBand } from "@/components/home/Sections";
import { getCatalogue } from "@/lib/storefront";
export const dynamic = "force-dynamic";
export default async function Home() {
  const catalogue = await getCatalogue();
  const featured = catalogue.products.filter((p) => p.featured);
  return (<><Hero /><Categories categories={catalogue.categories} /><Featured products={featured.length ? featured : catalogue.products.slice(0, 8)} notice={catalogue.message || undefined} /><Promo /><Why /><AboutBand /><Wholesale /><NewsletterBand /></>);
}
