import Link from "next/link";
import { SearchX } from "lucide-react";
export default function ProductNotFound() {
  return <section className="section text-center">
    <SearchX size={52} className="mx-auto text-emeraldbrand" />
    <h1 className="h2 mt-5">Product Not Found</h1>
    <p className="mx-auto mt-3 max-w-md text-lg">That product is not in the Height Ventures catalogue. Browse the shop for available frozen foods.</p>
    <Link href="/shop" className="btn-primary mt-7">Shop Frozen Foods</Link>
  </section>;
}
