import type { ReactNode } from "react";
import Link from "@/components/dashboard/link";
import { ExternalLink, Printer } from "lucide-react";
import { canEdit, canView, type AccessMap } from "@/lib/access";
import type { Column, Resource } from "@/lib/dashboard/resources";
import { labelOf, type Option } from "@/lib/dashboard/options";
import { plainValue } from "@/lib/dashboard/display";
import { publicUrlFor } from "@/lib/dashboard/queries";
import { toggleField } from "@/lib/dashboard/actions/records";
import { dateTime, naira, shortDate } from "@/lib/format";
import { ToggleSwitch } from "./controls";
import { RowCheck, SelectAll } from "./bulk";
import { Muted, StatusBadge } from "./ui";

type Row = Record<string, unknown>;

const notSet = <Muted>Not set</Muted>;

function money(name: string, v: unknown): ReactNode {
  if (v == null || v === "") return notSet;
  const n = Number(v);
  if (/balance/.test(name)) {
    if (n === 0) return <span className="dgood">Paid up</span>;
    if (n < 0) return <span className="dgood">Credit {naira(-n)}</span>;
    return <strong className="dowed">{naira(n)}</strong>;
  }
  return naira(n);
}

export function cellValue(col: Column, row: Row, relations: Record<string, Option[]>): ReactNode {
  const v = row[col.name];
  switch (col.type) {
    case "money":
      return money(col.name, v);
    case "date":
      return v ? shortDate(v) : notSet;
    case "datetime":
      return v ? dateTime(v) : notSet;
    case "number":
      if (v == null) return <Muted>—</Muted>;
      if (col.of) return row[col.of] == null ? String(v) : `${v} / ${row[col.of]}`;
      return <span className={Number(v) < 0 ? "dowed" : undefined}>{String(v)}</span>;
    case "select":
      return labelOf(col.options, v) || notSet;
    case "badge":
      return <StatusBadge value={v} options={col.options} toneMap={col.tones} />;
    case "list":
      return Array.isArray(v) && v.length ? v.join(", ") : notSet;
    default: {
      const text = plainValue(col.name, v, relations);
      if (!text) return notSet;
      return text.length > 120 ? `${text.slice(0, 117)}…` : text;
    }
  }
}

const toggleable = new Set(["published", "in_stock", "featured"]);

export const recordHref = (resource: Resource, row: Row) =>
  `/dashboard/${resource.key}/${encodeURIComponent(String(row[resource.idColumn]))}`;

/**
 * The table of records for a list or a related list. With `bulkFormId`, rows
 * get tick-boxes for the bulk bar.
 */
export function RecordTable({
  resource,
  rows,
  relations,
  access,
  bulkFormId,
  hide = [],
}: {
  resource: Resource;
  rows: Row[];
  relations: Record<string, Option[]>;
  access: AccessMap;
  bulkFormId?: string;
  hide?: string[];
}) {
  const editable = canEdit(access, resource.area);
  const columns = resource.columns.filter((c) => (!c.needs || canView(access, c.needs)) && !hide.includes(c.name));
  const narrow = (c: Column, i: number) => (i > 1 && !(c.type === "boolean" && toggleable.has(c.name)) ? "dtable-hide-sm" : undefined);

  return (
    <div className="dtable-wrap">
      <table className="dtable">
        <thead>
          <tr>
            {bulkFormId && (
              <th className="dtable__select">
                <SelectAll formId={bulkFormId} />
              </th>
            )}
            {columns.map((c, i) => (
              <th key={c.name} className={narrow(c, i)}>
                {c.label}
              </th>
            ))}
            <th className="dtable__actions">
              <span className="sr-only">Actions</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => {
            const id = String(row[resource.idColumn]);
            const href = recordHref(resource, row);
            const site = publicUrlFor(resource, row);
            const title = String(row[resource.titleField] ?? "") || `(untitled ${resource.singular})`;
            return (
              <tr key={id}>
                {bulkFormId && (
                  <td className="dtable__select">
                    <RowCheck formId={bulkFormId} value={id} label={`Select ${title}`} />
                  </td>
                )}
                {columns.map((c, i) => {
                  const sub = c.sub ? plainValue(c.sub, row[c.sub], relations) : "";
                  let cell: ReactNode;
                  if (i === 0) {
                    cell = (
                      <Link href={href} className="dtable__main">
                        {c.name === resource.titleField ? title : cellValue(c, row, relations)}
                      </Link>
                    );
                  } else if (c.type === "boolean") {
                    cell =
                      editable && toggleable.has(c.name) && resource.fields.some((f) => f.name === c.name) ? (
                        <ToggleSwitch
                          on={Boolean(row[c.name])}
                          label={`${c.label}: ${row[c.name] ? "yes" : "no"}`}
                          action={toggleField.bind(null, resource.key, id, c.name, !row[c.name])}
                        />
                      ) : (
                        <StatusBadge value={row[c.name] ? "yes" : "no"} options={[{ value: "yes", label: "Yes" }, { value: "no", label: "No" }]} toneMap={{ yes: "good", no: "muted" }} />
                      );
                  } else cell = cellValue(c, row, relations);
                  return (
                    <td key={c.name} className={narrow(c, i)}>
                      {cell}
                      {sub && <span className="dtable__sub">{sub}</span>}
                    </td>
                  );
                })}
                <td className="dtable__actions">
                  {site && (
                    <a href={site} target="_blank" rel="noopener noreferrer" className="dbtn dbtn--ghost dbtn--sm" title="View on website" aria-label={`View ${title} on the website`}>
                      <ExternalLink aria-hidden="true" />
                    </a>
                  )}
                  {resource.print && (
                    <a
                      href={resource.print.path.replace("{id}", encodeURIComponent(id))}
                      target="_blank"
                      rel="noopener"
                      className="dbtn dbtn--ghost dbtn--sm"
                      title={resource.print.label}
                      aria-label={`${resource.print.label}: ${title}`}
                    >
                      <Printer aria-hidden="true" />
                    </a>
                  )}
                  <Link href={href} className="dbtn dbtn--ghost dbtn--sm">
                    {editable ? "Edit" : "View"}
                  </Link>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
