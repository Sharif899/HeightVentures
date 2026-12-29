import { Hero, Categories, Featured, Promo, Why, AboutBand, Wholesale } from "@/components/home/Sections";
import { getCatalogue } from "@/lib/storefront";
export const dynamic = "force-dynamic";
export default async function Home() {
  const catalogue = await getCatalogue();
  const featured = catalogue.products.slice(0, 8);
  return (<><Hero /><Categories categories={catalogue.categories} /><Featured products={featured} notice={catalogue.message || undefined} /><Promo /><Why /><AboutBand /><Wholesale /></>);
}
