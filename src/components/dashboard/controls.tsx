"use client";

import { useActionState, useId, useState, useTransition, type ReactNode } from "react";
import { Check, Copy, Loader2 } from "lucide-react";
import type { FormState } from "@/lib/dashboard/form-state";
import type { Option } from "@/lib/dashboard/options";

type Action = (prev: FormState, fd: FormData) => Promise<FormState>;
const idle: FormState = { status: "idle" };

/** On/off switch for quick changes in lists (show on site, in stock). */
export function ToggleSwitch({ on, label, action }: { on: boolean; label: string; action: () => Promise<FormState | void> }) {
  const [pending, start] = useTransition();
  const [optimistic, setOptimistic] = useState(on);
  const [error, setError] = useState<string | null>(null);
  return (
    <span className="dswitch-wrap">
      <button
        type="button"
        role="switch"
        aria-checked={pending ? optimistic : on}
        aria-label={label}
        title={error ?? label}
        className="dswitch"
        disabled={pending}
        onClick={() => {
          setOptimistic(!on);
          setError(null);
          start(async () => {
            const res = await action();
            if (res && res.status === "error") setError(res.message ?? "Couldn't change it.");
          });
        }}
      />
      {error && <span className="dfield__error dswitch__error">{error}</span>}
    </span>
  );
}

/** Runs a server action from a button, optionally asking first. */
export function ActionButton({
  action,
  confirm,
  children,
  className = "dbtn dbtn--ghost dbtn--sm",
  doneText,
}: {
  action: () => Promise<FormState | void>;
  confirm?: string;
  children: ReactNode;
  className?: string;
  doneText?: string;
}) {
  const [pending, start] = useTransition();
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  return (
    <span className="dinline">
      <button
        type="button"
        className={className}
        disabled={pending}
        onClick={() => {
          if (confirm && !window.confirm(confirm)) return;
          setMessage(null);
          start(async () => {
            const res = await action();
            if (res && res.status === "error") setMessage({ ok: false, text: res.message ?? "Something went wrong." });
            else if (doneText || (res && res.message)) setMessage({ ok: true, text: doneText ?? res?.message ?? "" });
          });
        }}
      >
        {pending && <Loader2 className="animate-spin" aria-hidden="true" />}
        {children}
      </button>
      {message && (
        <span className={message.ok ? "dfield__help" : "dfield__error"} role={message.ok ? "status" : "alert"}>
          {message.text}
        </span>
      )}
    </span>
  );
}

/** Button that asks for confirmation, then runs a server action (deletes). */
export function ConfirmButton({
  action,
  confirm,
  children,
  className = "dbtn dbtn--danger dbtn--sm",
}: {
  action: () => Promise<FormState | void>;
  confirm: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <ActionButton action={action} confirm={confirm} className={className}>
      {children}
    </ActionButton>
  );
}

export function FormMessage({ state }: { state: FormState }) {
  if (!state.message) return null;
  return (
    <div className={`dflash dflash--${state.status === "success" ? "ok" : "error"}`} role={state.status === "error" ? "alert" : "status"}>
      <div style={{ whiteSpace: "pre-line" }}>{state.message}</div>
    </div>
  );
}

/**
 * A form wired to a server action, with a status message and field errors.
 * React clears the form after a successful save; after an error it is
 * re-created with what was typed (state.values), so nothing is lost.
 */
export function StateForm({
  action,
  children,
  submit,
  className = "dform",
  secondary,
}: {
  action: Action;
  children: (state: FormState) => ReactNode;
  submit: string;
  className?: string;
  secondary?: ReactNode;
}) {
  const [state, formAction, pending] = useActionState(action, idle);
  return (
    <form action={formAction} className={className} key={JSON.stringify(state.values ?? null)} noValidate>
      <FormMessage state={state} />
      {children(state)}
      <div className="dform__actions">
        <button type="submit" className="dbtn dbtn--accent" disabled={pending}>
          {pending && <Loader2 className="animate-spin" aria-hidden="true" />}
          {pending ? "Saving…" : submit}
        </button>
        {secondary}
      </div>
    </form>
  );
}

type FieldProps = {
  name: string;
  label: string;
  state: FormState;
  defaultValue?: string | null;
  help?: string;
  placeholder?: string;
  half?: boolean;
  required?: boolean;
};

// Ids are unique per field instance: Next.js keeps visited pages in the
// document (hidden), so fixed ids could repeat and confuse labels.
function FieldShell({ id, name, label, state, help, half, required, children }: FieldProps & { id: string; children: ReactNode }) {
  const error = state.fieldErrors?.[name];
  return (
    <div className={`dfield${half ? " dfield--half" : ""}`}>
      <label htmlFor={id}>
        {label} {required && <span className="dfield__req">*</span>}
      </label>
      {children}
      {help && (
        <p className="dfield__help" id={`${id}-help`}>
          {help}
        </p>
      )}
      {error && <p className="dfield__error">{error}</p>}
    </div>
  );
}

const valueOf = (p: FieldProps) => p.state.values?.[p.name] ?? p.defaultValue ?? "";

/** Labelled input for StateForm children. */
export function Input(props: FieldProps & { type?: string; autoComplete?: string; maxLength?: number }) {
  const { name, type = "text", placeholder, autoComplete, state, help, maxLength } = props;
  const id = useId();
  return (
    <FieldShell {...props} id={id}>
      <input
        id={id}
        name={name}
        type={type}
        className="dinput"
        defaultValue={type === "password" ? undefined : valueOf(props)}
        placeholder={placeholder}
        autoComplete={autoComplete}
        maxLength={maxLength}
        aria-invalid={state.fieldErrors?.[name] ? true : undefined}
        aria-describedby={help ? `${id}-help` : undefined}
      />
    </FieldShell>
  );
}

export function TextArea(props: FieldProps & { rows?: number; maxLength?: number }) {
  const { name, rows = 3, placeholder, state, help, maxLength } = props;
  const id = useId();
  return (
    <FieldShell {...props} id={id}>
      <textarea
        id={id}
        name={name}
        rows={rows}
        className="dinput"
        defaultValue={valueOf(props)}
        placeholder={placeholder}
        maxLength={maxLength}
        aria-invalid={state.fieldErrors?.[name] ? true : undefined}
        aria-describedby={help ? `${id}-help` : undefined}
      />
    </FieldShell>
  );
}

export function Select(props: FieldProps & { options: Option[]; empty?: string }) {
  const { name, options, empty, state, help } = props;
  const id = useId();
  return (
    <FieldShell {...props} id={id}>
      <select
        id={id}
        name={name}
        className="dinput"
        defaultValue={valueOf(props)}
        aria-invalid={state.fieldErrors?.[name] ? true : undefined}
        aria-describedby={help ? `${id}-help` : undefined}
      >
        {empty !== undefined && <option value="">{empty}</option>}
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </FieldShell>
  );
}

export function Checkbox({ name, label, state, defaultChecked, help }: { name: string; label: string; state: FormState; defaultChecked?: boolean; help?: string }) {
  const checked = state.values ? state.values[name] === "on" : defaultChecked;
  return (
    <div className="dfield">
      <label className="dcheck">
        <input type="checkbox" name={name} defaultChecked={checked} />
        <span>{label}</span>
      </label>
      {help && <p className="dfield__help">{help}</p>}
    </div>
  );
}

export function CopyButton({ text, label = "Copy link" }: { text: string; label?: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      className="dbtn dbtn--ghost dbtn--sm"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setDone(true);
          setTimeout(() => setDone(false), 1500);
        } catch {
          window.prompt("Copy this:", text);
        }
      }}
    >
      {done ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />} {done ? "Copied" : label}
    </button>
  );
}
