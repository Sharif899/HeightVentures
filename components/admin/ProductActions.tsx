"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Archive, ArchiveRestore, Eye, EyeOff, Star } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

export default function ProductActions({
  id, name, active, featured, archived,
}: {
  id: string; name: string; active: boolean; featured: boolean; archived: boolean;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const run = async (patch: Record<string, unknown>, confirmText?: string) => {
    if (confirmText && !window.confirm(confirmText)) return;
    const supabase = createClient();
    if (!supabase) return;
    setBusy(true);
    const { error } = await supabase.from("products").update(patch).eq("id", id);
    setBusy(false);
    if (error) window.alert(error.message);
    router.refresh();
  };
  const btn = "inline-flex items-center gap-1 rounded-full bg-ice px-3 py-1.5 text-sm font-bold text-navy hover:bg-emerald-100 disabled:opacity-50";
  return (
    <span className="flex flex-wrap gap-2">
      <button disabled={busy} className={btn} onClick={() => run({ active: !active })}>
        {active ? <EyeOff size={14} /> : <Eye size={14} />} {active ? "Hide" : "Show"}
      </button>
      <button disabled={busy} className={btn} onClick={() => run({ featured: !featured })}>
        <Star size={14} /> {featured ? "Unfeature" : "Feature"}
      </button>
      {archived ? (
        <button disabled={busy} className={btn} onClick={() => run({ archived_at: null, active: true })}>
          <ArchiveRestore size={14} /> Restore
        </button>
      ) : (
        <button disabled={busy} className={`${btn} text-red-700`}
          onClick={() => run({ archived_at: new Date().toISOString(), active: false }, `Archive ${name}? It will leave the shop. Past orders stay intact.`)}>
          <Archive size={14} /> Archive
        </button>
      )}
    </span>
  );
}
