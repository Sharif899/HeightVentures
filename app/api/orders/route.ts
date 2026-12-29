import { NextResponse } from "next/server";
import { validateCheckout } from "@/lib/whatsapp";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Create an order through the create_order RPC. The browser sends only
 * variant ids and quantities; prices, availability, stock and totals are
 * recalculated in the database. Idempotency key prevents duplicate orders.
 */
export async function POST(request: Request) {
  if (!isSupabaseConfigured) {
    return NextResponse.json(
      { error: "Backend not configured yet. Order on WhatsApp without an order number.", code: "backend_not_configured" },
      { status: 503 },
    );
  }
  let body: any;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }
  const details = {
    name: String(body?.details?.name ?? ""),
    phone: String(body?.details?.phone ?? ""),
    address: String(body?.details?.address ?? ""),
    area: String(body?.details?.area ?? ""),
    instructions: String(body?.details?.instructions ?? ""),
  };
  const errors = validateCheckout(details);
  if (Object.keys(errors).length > 0) {
    return NextResponse.json({ error: "Please complete the highlighted checkout details.", fields: errors }, { status: 422 });
  }
  const items = Array.isArray(body?.items) ? body.items : [];
  if (items.length === 0 || items.length > 100) {
    return NextResponse.json({ error: "Your cart is empty." }, { status: 422 });
  }
  for (const item of items) {
    if (!UUID.test(String(item?.variantId ?? "")) || !Number.isInteger(item?.quantity) || item.quantity <= 0 || item.quantity > 999) {
      return NextResponse.json({ error: "A cart item is invalid. Please refresh your cart and try again." }, { status: 422 });
    }
  }
  const idempotencyKey = String(body?.idempotencyKey ?? "");
  if (idempotencyKey.length < 16 || idempotencyKey.length > 128) {
    return NextResponse.json({ error: "Invalid checkout session. Please try again." }, { status: 422 });
  }
  const supabase = await createClient();
  if (!supabase) {
    return NextResponse.json({ error: "Backend not configured yet.", code: "backend_not_configured" }, { status: 503 });
  }
  const { data, error } = await supabase.rpc("create_order", {
    p_idempotency_key: idempotencyKey,
    p_customer_name: details.name,
    p_customer_phone: details.phone,
    p_delivery_address: details.address,
    p_delivery_area: details.area,
    p_additional_instructions: details.instructions,
    p_items: items.map((i: any) => ({ variant_id: i.variantId, quantity: i.quantity })),
  });
  if (error) {
    return NextResponse.json(
      { error: error.message || "We could not create your order. Please try again or order on WhatsApp." },
      { status: 422 },
    );
  }
  return NextResponse.json(data, { status: data?.duplicate ? 200 : 201 });
}
