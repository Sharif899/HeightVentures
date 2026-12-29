import { NextResponse } from "next/server";
import { getCatalogue } from "@/lib/storefront";

export const dynamic = "force-dynamic";

export async function GET() {
  const catalogue = await getCatalogue();
  return NextResponse.json(catalogue, { headers: { "Cache-Control": "no-store" } });
}
