import { History, MessageSquareText, Pencil, Plus, Trash2 } from "lucide-react";
import type { Field } from "@/lib/dashboard/resources";
import { labelOf, type Option } from "@/lib/dashboard/options";
import type { ActivityRow } from "@/lib/dashboard/queries";
import { addNote, deleteNote } from "@/lib/dashboard/actions/enquiries";
import { dateTime, naira, shortDate } from "@/lib/format";
import { ActionButton } from "./controls";
import { NoteForm } from "./forms";

const humanise = (name: string) => name.replace(/_naira$/, "").replace(/_id$/, "").replace(/_/g, " ").replace(/^./, (c) => c.toUpperCase());

function show(value: unknown, field: Field | undefined, options: Option[] | undefined) {
  if (value == null || value === "" || (Array.isArray(value) && !value.length)) return "empty";
  if (typeof value === "boolean") return value ? "yes" : "no";
  if (Array.isArray(value)) return value.join(", ");
  if (field?.type === "money") return naira(value);
  if (field?.type === "date") return shortDate(value);
  if (options) return labelOf(options, value);
  return String(value);
}

/**
 * A record's history: who created and changed it (field by field), plus notes
 * staff added. Newest first.
 */
export function Timeline({
  items,
  fields = [],
  relations = {},
  note,
  entity,
  meId,
  isAdmin,
  title = "History & notes",
}: {
  items: ActivityRow[];
  fields?: Field[];
  relations?: Record<string, Option[]>;
  note?: { entity: string; id: string } | null;
  /** The table this history belongs to (its own name isn't repeated on each line). */
  entity?: string;
  meId: string;
  isAdmin: boolean;
  title?: string;
}) {
  const fieldFor = (name: string) => fields.find((f) => f.name === name);
  return (
    <section className="dcard" aria-label={title}>
      <h2 className="dcard__title">
        <History aria-hidden="true" width={18} height={18} /> {title}
      </h2>
      {note && <NoteForm action={addNote.bind(null, note.entity, note.id)} />}
      {items.length === 0 ? (
        <p className="dmuted">Nothing yet. Changes made in the dashboard are recorded here automatically.</p>
      ) : (
        <ol className="dtimeline">
          {items.map((a) => {
            const Icon = a.action === "note" ? MessageSquareText : a.action === "create" ? Plus : a.action === "delete" ? Trash2 : Pencil;
            const changes = Object.entries(a.changes ?? {});
            return (
              <li key={a.id} className={`dtimeline__item dtimeline__item--${a.action}`}>
                <span className="dtimeline__icon" aria-hidden="true">
                  <Icon />
                </span>
                <div className="dtimeline__body">
                  <p className="dtimeline__meta">
                    <strong>{a.actor_name ?? "Someone"}</strong>{" "}
                    {a.action === "note" ? "added a note" : a.action === "create" ? "created this" : a.action === "delete" ? "deleted this" : "changed"}
                    {a.entity !== (entity ?? note?.entity) && a.entity_label ? ` · ${a.entity_label}` : ""} · <time dateTime={a.at}>{dateTime(a.at)}</time>
                  </p>
                  {a.action === "note" && <p className="dtimeline__note">{a.note}</p>}
                  {a.action === "update" && changes.length > 0 && (
                    <ul className="dtimeline__changes">
                      {changes.slice(0, 12).map(([key, [from, to]]) => {
                        const field = fieldFor(key);
                        const options = field?.options ?? relations[key];
                        return (
                          <li key={key}>
                            <span>{field?.label.replace(/\s*\(₦\)$/, "") ?? humanise(key)}:</span> {show(from, field, options)} → <strong>{show(to, field, options)}</strong>
                          </li>
                        );
                      })}
                      {changes.length > 12 && <li>…and {changes.length - 12} more fields</li>}
                    </ul>
                  )}
                  {a.action === "note" && (a.actor_id === meId || isAdmin) && (
                    <ActionButton action={deleteNote.bind(null, a.id)} confirm="Delete this note?" className="dlink dtimeline__delete">
                      Delete note
                    </ActionButton>
                  )}
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
