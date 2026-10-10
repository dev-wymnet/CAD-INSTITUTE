import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { canView } from "@/lib/access";
import { supabaseServer } from "@/lib/supabase/server";
import { getResource } from "@/lib/dashboard/resources";
import { searchRelation } from "@/lib/dashboard/queries";

/**
 * Choices for a search-as-you-type field in a dashboard form, e.g.
 * /dashboard/api/options?resource=payments&field=enrolment_id&q=tolu
 * Only fields declared searchable in a module can be queried, and the
 * database's row-level security still decides which rows come back.
 */
export async function GET(request: Request) {
  const session = await getSession();
  if (!session?.staff?.active) return NextResponse.json({ error: "Not signed in" }, { status: 401 });

  const url = new URL(request.url);
  const resource = getResource(url.searchParams.get("resource") ?? "");
  const field = resource?.fields.find((f) => f.name === url.searchParams.get("field") && f.type === "relation" && f.relation?.search);
  if (!resource || !field?.relation) return NextResponse.json({ error: "Unknown field" }, { status: 404 });
  if (!canView(session.staff.access, resource.area)) return NextResponse.json({ error: "Not allowed" }, { status: 403 });

  const supabase = await supabaseServer();
  const options = await searchRelation(supabase, field.relation, url.searchParams.get("q") ?? "");
  return NextResponse.json(options, { headers: { "Cache-Control": "no-store" } });
}
