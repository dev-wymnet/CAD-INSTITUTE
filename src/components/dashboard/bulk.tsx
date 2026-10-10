"use client";

import { useActionState, useEffect, useId, useState } from "react";
import { Loader2, Upload, X } from "lucide-react";
import type { FormState } from "@/lib/dashboard/form-state";

type Action = (prev: FormState, fd: FormData) => Promise<FormState>;
const idle: FormState = { status: "idle" };

export type BulkOp = { op: string; label: string; danger?: boolean; confirm?: string };

const boxes = (formId: string) => Array.from(document.querySelectorAll<HTMLInputElement>(`input[name="ids"][form="${formId}"]`));

/** Tick-box for a row; belongs to the bulk form by id, wherever it sits in the table. */
export function RowCheck({ formId, value, label }: { formId: string; value: string; label: string }) {
  return <input type="checkbox" name="ids" value={value} form={formId} aria-label={label} className="dtable__check" />;
}

export function SelectAll({ formId }: { formId: string }) {
  return (
    <input
      type="checkbox"
      className="dtable__check"
      aria-label="Select all rows on this page"
      onChange={(e) => {
        for (const box of boxes(formId)) box.checked = e.currentTarget.checked;
        document.dispatchEvent(new Event("bulk-change"));
      }}
    />
  );
}

/** Appears when rows are ticked: show/hide, set a status, delete… */
export function BulkBar({ formId, action, ops, noun }: { formId: string; action: Action; ops: BulkOp[]; noun: string }) {
  const [count, setCount] = useState(0);
  const [state, formAction, pending] = useActionState(async (prev: FormState, fd: FormData) => {
    const res = await action(prev, fd);
    if (res.status === "success") {
      // Untick everything once the change has been made.
      for (const b of boxes(formId)) b.checked = false;
      document.querySelectorAll<HTMLInputElement>(".dtable thead .dtable__check").forEach((b) => (b.checked = false));
      setCount(0);
    }
    return res;
  }, idle);

  useEffect(() => {
    const update = () => setCount(boxes(formId).filter((b) => b.checked).length);
    const onChange = (e: Event) => {
      const t = e.target as HTMLInputElement | null;
      if (!t || t.name === "ids" || e.type === "bulk-change") update();
    };
    document.addEventListener("change", onChange);
    document.addEventListener("bulk-change", onChange);
    return () => {
      document.removeEventListener("change", onChange);
      document.removeEventListener("bulk-change", onChange);
    };
  }, [formId]);

  return (
    <>
      <form id={formId} action={formAction} />
      {(count > 0 || state.message) && (
        <div className={`dbulk${count > 0 ? " is-open" : ""}`} role="region" aria-label="Bulk actions">
          {count > 0 ? (
            <>
              <strong>
                {count} {noun} selected
              </strong>
              <span className="dbulk__ops">
                {ops.map((o) => (
                  <button
                    key={o.op}
                    type="submit"
                    form={formId}
                    name="op"
                    value={o.op}
                    className={`dbtn dbtn--sm ${o.danger ? "dbtn--danger" : "dbtn--ghost"}`}
                    disabled={pending}
                    onClick={(e) => {
                      if (o.confirm && !window.confirm(o.confirm.replace("{n}", String(count)))) e.preventDefault();
                    }}
                  >
                    {o.label}
                  </button>
                ))}
              </span>
              {pending && <Loader2 className="animate-spin" aria-hidden="true" />}
            </>
          ) : null}
          {state.message && (
            <span className={state.status === "error" ? "dfield__error" : "dfield__help"} role={state.status === "error" ? "alert" : "status"}>
              {state.message}
            </span>
          )}
        </div>
      )}
    </>
  );
}

/** CSV import: choose a file, see what happened (nothing is saved if any row has a problem). */
export function ImportButton({ action, label }: { action: Action; label: string }) {
  const [state, formAction, pending] = useActionState(action, idle);
  const [open, setOpen] = useState(false);
  const titleId = useId();
  return (
    <>
      <button type="button" className="dbtn dbtn--ghost" onClick={() => setOpen(true)}>
        <Upload aria-hidden="true" /> Import CSV
      </button>
      {open && (
        <div className="dmodal" role="dialog" aria-modal="true" aria-labelledby={titleId} onKeyDown={(e) => e.key === "Escape" && setOpen(false)}>
          <div className="dmodal__card">
            <div className="dmodal__head">
              <h2 id={titleId}>Import {label}</h2>
              <button type="button" className="dmodal__close" aria-label="Close the import window" onClick={() => setOpen(false)}>
                <X aria-hidden="true" />
              </button>
            </div>
            <ol className="dsteps">
              <li>Export the list (Export CSV) and open it in Excel or Google Sheets.</li>
              <li>Add rows, or change existing ones. Keep the headings and the ID column as they are; leave ID empty for new rows.</li>
              <li>Save as CSV and choose the file below. If any row has a problem, nothing is saved and you&apos;ll see which rows to fix.</li>
            </ol>
            <form action={formAction} className="dform">
              <input type="file" name="file" accept=".csv,text/csv" className="dinput" required autoFocus />
              {state.message && (
                <div className={`dflash dflash--${state.status === "success" ? "ok" : "error"}`} role={state.status === "error" ? "alert" : "status"}>
                  <div style={{ whiteSpace: "pre-line" }}>{state.message}</div>
                </div>
              )}
              <div className="dform__actions">
                <button type="submit" className="dbtn dbtn--accent" disabled={pending}>
                  {pending && <Loader2 className="animate-spin" aria-hidden="true" />}
                  {pending ? "Importing…" : "Import"}
                </button>
                <button type="button" className="dbtn dbtn--ghost" onClick={() => setOpen(false)}>
                  Done
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
