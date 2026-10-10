import type { Metadata } from "next";
import Link from "@/components/dashboard/link";
import { Search } from "lucide-react";
import { requireStaff } from "@/lib/auth";
import { canView } from "@/lib/access";
import { supabaseServer } from "@/lib/supabase/server";
import { resources } from "@/lib/dashboard/resources";
import { cleanSearch } from "@/lib/dashboard/queries";
import { enquiryStatusOptions, enquiryTypeOptions, labelOf } from "@/lib/dashboard/options";
import { shortDate } from "@/lib/format";
import { Empty, PageHead, StatusBadge } from "@/components/dashboard/ui";

export const metadata: Metadata = { title: "Search" };

type Hit = { href: string; title: string; sub?: string; badge?: string };
type Group = { label: string; href: string; hits: Hit[] };

/**
 * One search across everything this person can see: enquiries, learners,
 * payments, certificates, courses, products, news, tasks… A phone number
 * matches however it was typed (0803…, +234 803…).
 */
export default async function SearchPage({ searchParams }: PageProps<"/dashboard/search">) {
  const staff = await requireStaff();
  const sp = await searchParams;
  const q = cleanSearch(typeof sp.q === "string" ? sp.q : "");
  const supabase = await supabaseServer();
  const groups: Group[] = [];

  if (q.length >= 2) {
    const phoneLike = q.replace(/\D/g, "").length >= 7 && /^[+\d\s()-]+$/.test(q);
    const jobs: Promise<Group | null>[] = [];

    if (canView(staff.access, "enquiries")) {
      jobs.push(
        (async () => {
          const hits: Hit[] = [];
          if (phoneLike) {
            const { data } = await supabase.rpc("phone_matches", { p_phone: q });
            for (const m of (data ?? []) as { kind: string; id: string; label: string; at: string; status: string | null }[]) {
              if (m.kind === "enquiry") hits.push({ href: `/dashboard/enquiries/${m.id}`, title: m.label, sub: shortDate(m.at), badge: m.status ?? undefined });
            }
          } else {
            const { data } = await supabase
              .from("enquiries")
              .select("id, full_name, phone, type, status, created_at")
              .or(`full_name.ilike.%${q}%,email.ilike.%${q}%,phone.ilike.%${q}%,message.ilike.%${q}%`)
              .order("created_at", { ascending: false })
              .limit(6);
            for (const e of data ?? []) {
              hits.push({ href: `/dashboard/enquiries/${e.id}`, title: e.full_name, sub: `${labelOf(enquiryTypeOptions, e.type)} · ${e.phone} · ${shortDate(e.created_at)}`, badge: e.status });
            }
          }
          return { label: "Enquiries", href: `/dashboard/enquiries?view=all&q=${encodeURIComponent(q)}`, hits };
        })(),
      );
    }

    for (const r of resources) {
      if (!canView(staff.access, r.area) || !r.searchColumns.length) continue;
      jobs.push(
        (async () => {
          let query = supabase.from(r.listSource ?? r.table).select("*");
          if (phoneLike && r.key === "learners") {
            const { data } = await supabase.rpc("phone_matches", { p_phone: q });
            const ids = ((data ?? []) as { kind: string; id: string }[]).filter((m) => m.kind === "learner").map((m) => m.id);
            if (!ids.length) return null;
            query = query.in("id", ids);
          } else {
            query = query.or(r.searchColumns.map((c) => `${c}.ilike.%${q}%`).join(","));
          }
          const { data } = await query.limit(6);
          const rows = (data ?? []) as Record<string, unknown>[];
          if (!rows.length) return null;
          const subColumn = r.columns[0]?.sub ?? r.columns[1]?.name;
          return {
            label: r.label,
            href: `/dashboard/${r.key}?q=${encodeURIComponent(q)}`,
            hits: rows.map((row) => ({
              href: `/dashboard/${r.key}/${encodeURIComponent(String(row[r.idColumn]))}`,
              title: String(row[r.titleField] ?? row[r.columns[0].name] ?? "(untitled)"),
              sub: subColumn && row[subColumn] != null ? String(row[subColumn]) : undefined,
            })),
          };
        })(),
      );
    }

    const results = await Promise.all(jobs.map((j) => j.catch(() => null)));
    for (const g of results) if (g && g.hits.length) groups.push(g);
  }

  const total = groups.reduce((s, g) => s + g.hits.length, 0);

  return (
    <>
      <PageHead title="Search" lead="Search everything you have access to. Tip: press Ctrl+K (or /) anywhere in the dashboard to jump here." />
      <form className="dtoolbar" role="search">
        <div className="dsearch dsearch--wide">
          <Search aria-hidden="true" className="dsearch__icon" />
          <input name="q" type="search" defaultValue={q} className="dinput" placeholder="Name, phone number, receipt, certificate code, course, product…" aria-label="Search" autoFocus />
        </div>
        <button type="submit" className="dbtn dbtn--accent">
          Search
        </button>
      </form>

      {q.length < 2 ? (
        <Empty title="Type at least two letters">
          <p>For example a learner&apos;s name, a phone number, a receipt number (R-2026-…) or a certificate code (CAD-…).</p>
        </Empty>
      ) : total === 0 ? (
        <Empty title={`Nothing matches “${q}”`}>
          <p>Check the spelling, or try part of the name or number.</p>
        </Empty>
      ) : (
        <div className="dgrid dgrid--2 dgrid--top">
          {groups.map((g) => (
            <section key={g.label} className="dcard">
              <div className="dcard__head">
                <h2 className="dcard__title">{g.label}</h2>
                <Link href={g.href} className="dlink">
                  See all
                </Link>
              </div>
              <ul className="dlist">
                {g.hits.map((h) => (
                  <li key={h.href} className="dlist__split">
                    <div>
                      <Link href={h.href} className="dtable__main">
                        {h.title}
                      </Link>
                      {h.sub && <span className="dtable__sub">{h.sub}</span>}
                    </div>
                    {h.badge && <StatusBadge value={h.badge} options={enquiryStatusOptions} />}
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
    </>
  );
}
