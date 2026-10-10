"use client";

import { useActionState, useEffect, useId, useRef, useState, useTransition, type ReactNode } from "react";
import Link from "@/components/dashboard/link";
import { Copy, ExternalLink, Loader2, Printer, ShieldCheck, Trash2 } from "lucide-react";
import type { Field, Resource } from "@/lib/dashboard/resources";
import type { Option } from "@/lib/dashboard/options";
import type { Values } from "@/lib/dashboard/form-values";
import type { FormState } from "@/lib/dashboard/form-state";
import { accreditationLabel } from "@/lib/accreditation";
import type { AccreditationStatus } from "@/lib/types";
import { DirtyContext } from "./dirty";
import { EvidenceField, GalleryField, MediaField, RelationPicker } from "./fields";

type Action = (prev: FormState, fd: FormData) => Promise<FormState>;
const idle: FormState = { status: "idle" };

function previewLabel(v: Values) {
  return accreditationLabel({
    accreditation: {
      status: (v.accreditation_status || "none") as AccreditationStatus,
      managementAuthorized: v.management_authorized === "on",
      evidenceOnFile: v.evidence_on_file === "on",
      approvedTitle: v.approved_title || null,
      nsqLevel: v.nsq_level || null,
    },
  });
}

/** Unticked checkboxes are absent from submitted form data. */
function booleanAware(fields: Field[], typed: Values): Values {
  const out = { ...typed };
  for (const f of fields) if (f.type === "boolean") out[f.name] = typed[f.name] === "on" ? "on" : "";
  return out;
}

/**
 * Warns before leaving a form with unsaved changes: closing the tab, or
 * clicking a link inside the dashboard.
 */
function useLeaveGuard(active: boolean) {
  useEffect(() => {
    if (!active) return;
    const message = "You have unsaved changes. Leave without saving?";
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
    };
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const a = (e.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!a || a.target === "_blank" || a.hasAttribute("download") || a.dataset.noGuard !== undefined) return;
      if (new URL(a.href, location.href).origin !== location.origin) return;
      if (!window.confirm(message)) {
        e.preventDefault();
        e.stopPropagation();
      }
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    document.addEventListener("click", onClick, true);
    return () => {
      window.removeEventListener("beforeunload", onBeforeUnload);
      document.removeEventListener("click", onClick, true);
    };
  }, [active]);
}

export function RecordForm({
  resource,
  initial,
  isNew,
  isAdmin,
  readOnly = false,
  relationOptions,
  evidenceUrl,
  publicUrl,
  printUrl,
  duplicateUrl,
  action,
  deleteAction,
  notice,
}: {
  resource: Resource;
  initial: Values;
  isNew: boolean;
  isAdmin: boolean;
  readOnly?: boolean;
  relationOptions: Record<string, Option[]>;
  evidenceUrl: string | null;
  publicUrl: string | null;
  printUrl: string | null;
  duplicateUrl: string | null;
  action: Action;
  deleteAction: (() => Promise<FormState>) | null;
  notice?: ReactNode;
}) {
  const [state, formAction, pending] = useActionState(action, idle);
  const fields = resource.fields.filter((f) => isAdmin || !f.adminOnly);
  const values = state.values ? { ...initial, ...booleanAware(fields, state.values) } : initial;

  const watchedNames = new Set(fields.flatMap((f) => (f.showIf ? [f.showIf.field] : [])));
  const [watched, setWatched] = useState<Values>(() => Object.fromEntries([...watchedNames].map((n) => [n, values[n] ?? ""])));
  const [preview, setPreview] = useState(() => (resource.key === "programmes" ? previewLabel(values) : null));
  const [dirty, setDirty] = useState(false);
  const [deleting, startDelete] = useTransition();
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const autoFilled = useRef(new Set<string>());
  // Unique per form: visited pages stay in the document (hidden), so fixed ids could repeat.
  const uid = useId();
  const errors = state.fieldErrors ?? {};

  useLeaveGuard(!readOnly && (dirty || state.status === "error") && !pending);

  // Ctrl+S / ⌘S saves.
  useEffect(() => {
    if (readOnly) return;
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        formRef.current?.requestSubmit();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [readOnly]);

  /** Fills linked fields from a chosen record (e.g. a product's price), without overwriting typing. */
  function choose(field: Field, option: Option | null) {
    const form = formRef.current;
    if (!form) return;
    setDirty(true);
    for (const other of field.clears ?? []) {
      const el = form.elements.namedItem(other) as HTMLSelectElement | null;
      if (el && option) el.value = "";
    }
    if (!field.relation?.fill || !option?.data) return;
    for (const [target, column] of Object.entries(field.relation.fill)) {
      const el = form.elements.namedItem(target) as HTMLInputElement | null;
      if (!el || (el.value && !autoFilled.current.has(target))) continue;
      const v = option.data[column];
      el.value = v == null ? "" : String(v);
      autoFilled.current.add(target);
    }
  }

  const sections: { title: string; admin: boolean; fields: Field[] }[] = [];
  for (const f of fields) {
    if (f.showIf && !f.showIf.is.includes(watched[f.showIf.field] ?? "")) continue;
    const title = f.section ?? "Details";
    let section = sections.find((s) => s.title === title);
    if (!section) sections.push((section = { title, admin: false, fields: [] }));
    section.admin ||= Boolean(f.adminOnly);
    section.fields.push(f);
  }
  const single = sections.length === 1 && sections[0].title === "Details";

  const onDelete = () => {
    if (!deleteAction) return;
    const hide = fields.some((f) => f.name === "published") ? ' To hide it instead, untick "Show on the website".' : "";
    if (!window.confirm(`Delete this ${resource.singular}? This can't be undone.${hide}`)) return;
    setDeleteError(null);
    setDirty(false);
    startDelete(async () => {
      const res = await deleteAction();
      if (res?.status === "error") setDeleteError(res.message ?? "Couldn't delete.");
    });
  };

  return (
    <DirtyContext.Provider value={() => setDirty(true)}>
      <form
        ref={formRef}
        action={formAction}
        className="dform"
        key={JSON.stringify(state.values ?? null)}
        onSubmit={() => setDirty(false)}
        onChange={(e) => {
          const target = e.target as unknown as HTMLInputElement;
          if (target.name) autoFilled.current.delete(target.name);
          setDirty(true);
          if (watchedNames.has(target.name)) setWatched((w) => ({ ...w, [target.name]: target.value }));
          if (resource.key === "programmes") setPreview(previewLabel(Object.fromEntries(new FormData(e.currentTarget)) as Values));
        }}
        noValidate
      >
        {notice}
        {state.status === "error" && state.message && (
          <div className="dflash dflash--error" role="alert">
            <div style={{ whiteSpace: "pre-line" }}>{state.message}</div>
          </div>
        )}
        {readOnly && (
          <div className="dflash dflash--info" role="status">
            <div>You can view this {resource.singular}, but your role can&apos;t change it.</div>
          </div>
        )}

        <fieldset disabled={readOnly} className="dform__body">
          {sections.map((section) => (
            <section key={section.title} className={`dform__section${section.admin ? " dform__section--admin" : ""}`} aria-label={section.title}>
              {!single && (
                <h2 className="dform__section-title">
                  {section.admin && <ShieldCheck aria-hidden="true" width={18} height={18} />}
                  {section.title}
                </h2>
              )}
              {section.admin && (
                <p className="dform__section-note">
                  Administrators only. The public site shows NSQ wording only when management has authorised it, and “approved” wording
                  only with evidence on file and the exact approved title.
                </p>
              )}
              <div className="dform__grid">
                {section.fields.map((f) => (
                  <FieldInput
                    key={f.name}
                    uid={uid}
                    field={f}
                    value={values[f.name] ?? ""}
                    error={errors[f.name]}
                    resource={resource}
                    isNew={isNew}
                    options={f.type === "relation" || f.type === "course" ? (relationOptions[f.name] ?? []) : f.options}
                    evidenceUrl={evidenceUrl}
                    onChoose={(option) => choose(f, option)}
                  />
                ))}
              </div>
              {section.admin && resource.key === "programmes" && (
                <p className="dpreview">
                  Public wording: <strong>{preview ?? "none shown"}</strong>
                </p>
              )}
            </section>
          ))}
        </fieldset>

        <div className="dform__bar">
          {!readOnly && (
            <>
              <button type="submit" name="_next" value="" className="dbtn dbtn--accent" disabled={pending}>
                {pending && <Loader2 className="animate-spin" aria-hidden="true" />}
                {pending ? "Saving…" : isNew ? (resource.newLabel ?? `Create ${resource.singular}`) : "Save changes"}
              </button>
              {isNew && resource.addAnother && (
                <button type="submit" name="_next" value="new" className="dbtn dbtn--ghost" disabled={pending}>
                  Save and add another
                </button>
              )}
            </>
          )}
          <Link href={`/dashboard/${resource.key}`} className="dbtn dbtn--ghost">
            {readOnly ? "Back" : "Cancel"}
          </Link>
          {publicUrl && (
            <a href={publicUrl} target="_blank" rel="noopener noreferrer" className="dlink dinline">
              View on website <ExternalLink aria-hidden="true" width={14} height={14} />
            </a>
          )}
          {printUrl && (
            <a href={printUrl} target="_blank" rel="noopener" className="dbtn dbtn--ghost">
              <Printer aria-hidden="true" /> {resource.print?.label ?? "Print"}
            </a>
          )}
          {duplicateUrl && !readOnly && (
            <Link href={duplicateUrl} className="dbtn dbtn--ghost" title={`Copy this ${resource.singular} as a new draft`}>
              <Copy aria-hidden="true" /> Duplicate
            </Link>
          )}
          <span className="dform__bar-spacer" />
          {!readOnly && <span className="dform__hint">Ctrl+S saves</span>}
          {deleteError && (
            <span className="dfield__error" role="alert">
              {deleteError}
            </span>
          )}
          {deleteAction && !readOnly && (
            <button type="button" className="dbtn dbtn--danger" onClick={onDelete} disabled={deleting}>
              <Trash2 aria-hidden="true" /> {deleting ? "Deleting…" : "Delete"}
            </button>
          )}
        </div>
      </form>
    </DirtyContext.Provider>
  );
}

function FieldInput({
  uid,
  field: f,
  value,
  error,
  resource,
  isNew,
  options,
  evidenceUrl,
  onChoose,
}: {
  uid: string;
  field: Field;
  value: string;
  error?: string;
  resource: Resource;
  isNew: boolean;
  options?: Option[];
  evidenceUrl: string | null;
  onChoose: (option: Option | null) => void;
}) {
  const id = `${uid}f-${f.name}`;
  const describedBy = [f.help ? `${id}-help` : null, error ? `${id}-err` : null].filter(Boolean).join(" ") || undefined;
  const common = { id, name: f.name, "aria-invalid": error ? true : undefined, "aria-describedby": describedBy };
  const locked = f.lockOnEdit && !isNew;
  const folder = resource.key;

  if (f.type === "boolean") {
    return (
      <div className={`dfield${f.half ? " dfield--half" : ""}`}>
        <label className="dcheck">
          <input type="checkbox" {...common} defaultChecked={value === "on"} />
          <span>{f.label}</span>
        </label>
        {f.help && (
          <p id={`${id}-help`} className="dfield__help">
            {f.help}
          </p>
        )}
      </div>
    );
  }

  let control: ReactNode;
  switch (f.type) {
    case "readonly":
      control = (
        <>
          <p className="dreadonly" id={id}>
            {value || (isNew ? "Given automatically when saved" : "—")}
          </p>
          {f.lockOnEdit && isNew && value && <input type="hidden" name={f.name} value={value} />}
        </>
      );
      break;
    case "textarea":
      control = <textarea {...common} className="dinput" rows={f.rows ?? 3} defaultValue={value} placeholder={f.placeholder} />;
      break;
    case "list":
      control = <textarea {...common} className="dinput" rows={Math.max(4, value.split("\n").length + 1)} defaultValue={value} />;
      break;
    case "select":
    case "course":
      control = (
        <select {...common} className="dinput" defaultValue={value} disabled={locked}>
          {!f.required && <option value="">None</option>}
          {f.required && !value && <option value="">Choose…</option>}
          {groupOptions(options ?? [])}
        </select>
      );
      break;
    case "relation":
      if (f.relation?.search) {
        control = (
          <RelationPicker
            id={id}
            name={f.name}
            resourceKey={resource.key}
            initial={value ? ((options ?? []).find((o) => o.value === value) ?? { value, label: value }) : null}
            required={f.required}
            invalid={Boolean(error)}
            describedBy={describedBy}
            disabled={locked}
            onPick={onChoose}
          />
        );
      } else {
        control = (
          <select
            {...common}
            className="dinput"
            defaultValue={value}
            disabled={locked}
            onChange={(e) => onChoose((options ?? []).find((o) => o.value === e.target.value) ?? null)}
          >
            {!f.required && <option value="">None</option>}
            {f.required && !value && <option value="">Choose…</option>}
            {(options ?? []).map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        );
      }
      break;
    case "money":
      control = (
        <div className="dprefix">
          <span aria-hidden="true">₦</span>
          <input {...common} className="dinput" inputMode="numeric" defaultValue={value} placeholder="Not set" />
        </div>
      );
      break;
    case "number":
      control = <input {...common} className="dinput" type="number" min={f.signed ? undefined : 0} step={1} inputMode="numeric" defaultValue={value} />;
      break;
    case "date":
      control = <input {...common} className="dinput" type="date" defaultValue={value} />;
      break;
    case "email":
      control = <input {...common} className="dinput" type="email" autoComplete="off" defaultValue={value} placeholder={f.placeholder} />;
      break;
    case "phone":
      control = <input {...common} className="dinput" type="tel" inputMode="tel" defaultValue={value} placeholder={f.placeholder ?? "e.g. 0803 123 4567"} />;
      break;
    case "slug": {
      const slugLocked = !isNew && resource.idColumn === "slug";
      control = (
        <input
          {...common}
          className="dinput"
          defaultValue={value}
          disabled={slugLocked}
          placeholder={slugLocked ? undefined : "made from the title"}
          pattern="[a-z0-9-]*"
        />
      );
      break;
    }
    case "image":
      control = <MediaField id={id} name={f.name} defaultValue={value} folder={folder} invalid={Boolean(error)} describedBy={describedBy} />;
      break;
    case "video":
      control = <MediaField id={id} name={f.name} defaultValue={value} folder={folder} kind="video" invalid={Boolean(error)} describedBy={describedBy} />;
      break;
    case "images":
      control = <GalleryField name={f.name} defaultValue={value} folder={folder} />;
      break;
    case "evidence":
      control = <EvidenceField name={f.name} defaultValue={value} viewUrl={evidenceUrl} />;
      break;
    default:
      control = <input {...common} className="dinput" type={f.type === "url" ? "url" : "text"} defaultValue={value} placeholder={f.placeholder} />;
  }

  return (
    <div className={`dfield${f.half ? " dfield--half" : ""}`}>
      <label htmlFor={id}>
        {f.label} {f.required && !locked && f.type !== "readonly" && <span className="dfield__req">*</span>}
      </label>
      {control}
      {f.help && (
        <p id={`${id}-help`} className="dfield__help">
          {f.help}
        </p>
      )}
      {error && (
        <p id={`${id}-err`} className="dfield__error">
          {error}
        </p>
      )}
    </div>
  );
}

/** Options with a group become <optgroup>s (e.g. Programmes / Bootcamps). */
function groupOptions(options: Option[]) {
  const groups = [...new Set(options.map((o) => o.group ?? ""))];
  if (groups.length === 1 && !groups[0]) {
    return options.map((o) => (
      <option key={o.value} value={o.value}>
        {o.label}
      </option>
    ));
  }
  return groups.map((g) => (
    <optgroup key={g || "other"} label={g || "Other"}>
      {options
        .filter((o) => (o.group ?? "") === g)
        .map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
    </optgroup>
  ));
}
