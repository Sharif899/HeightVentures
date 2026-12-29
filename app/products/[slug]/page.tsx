import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronRight } from "lucide-react";
import { getCatalogue } from "@/lib/storefront";
import { findProduct, relatedProducts } from "@/lib/catalogue";
import { ProductCard } from "@/components/products/Cards";
import ProductDetails from "@/components/products/ProductDetails";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const { products } = await getCatalogue();
  const product = findProduct(products, slug);
  if (!product) return { title: "Product Not Found" };
  return { title: product.name, description: `${product.description} Order from Height Ventures in Osogbo on WhatsApp.`, openGraph: { title: `${product.name} | Height Ventures`, description: product.description, images: [product.image] } };
}

export default async function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const { products, message } = await getCatalogue();
  const product = findProduct(products, slug);
  if (!product) notFound();
  const related = relatedProducts(products, product);
  return (
    <section className="section pt-10">
      <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1 font-semibold text-slate-500">
        <Link href="/" className="hover:text-deep">Home</Link><ChevronRight size={15} />
        <Link href="/shop" className="hover:text-deep">Shop</Link><ChevronRight size={15} />
        <Link href={`/shop?category=${product.categorySlug}`} className="hover:text-deep">{product.category}</Link><ChevronRight size={15} />
        <span aria-current="page" className="text-navy">{product.name}</span>
      </nav>
      <div className="mt-8 grid items-start gap-10 lg:grid-cols-2">
        <div className="relative h-[340px] overflow-hidden rounded-[2rem] border-8 border-white shadow-soft sm:h-[500px]">
          <Image src={product.image} alt={product.alt} fill priority sizes="(max-width:1024px) 100vw, 50vw" className="object-cover" />
          <span className={`absolute right-4 top-4 badge ${product.available ? "bg-white text-deep" : "bg-red-600 text-white"}`}>{product.available ? "Available" : "Out of stock"}</span>
        </div>
        <ProductDetails product={product} notice={message || undefined} />
      </div>
      {related.length > 0 && (
        <div className="mt-20">
          <p className="eyebrow">Keep Shopping</p>
          <h2 className="h2 mt-3">Related Products</h2>
          <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">{related.map((p) => <ProductCard key={p.id} product={p} />)}</div>
        </div>
      )}
    </section>
  );
}
