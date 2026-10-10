"use client";

import Link from "next/link";
import { createContext, useContext, useId, type ReactNode } from "react";
import { CheckCircleIcon } from "@/components/ui/icons";
import type { EnquiryState } from "@/lib/enquiry";

/* Contact-page form parts: 20px labels over 64px light-grey fields. */

/** id of the error message, for the control's aria-describedby */
const errId = (id: string, error?: string) => (error ? `${id}-err` : undefined);

/*
 * Field ids are prefixed per form. Next.js keeps recently visited pages in the
 * document (hidden) so Back is instant; without a prefix the Apply, Register
 * and Contact forms would share ids like "f-email", and a label could point
 * at a hidden page's field instead of its own.
 */
const IdScope = createContext("");

export function FormIds({ children }: { children: ReactNode }) {
  const scope = useId();
  return <IdScope.Provider value={scope}>{children}</IdScope.Provider>;
}

const useScopedId = (id: string) => `${useContext(IdScope)}${id}`;

export function Field({ id: rawId, label, error, children }: { id: string; label: string; error?: string; children: ReactNode }) {
  const id = useScopedId(rawId);
  return (
    <div className="enq__field">
      <label htmlFor={id} className="enq__label">
        {label}
      </label>
      {children}
      {error && (
        <span id={errId(id, error)} className="enq__error">
          {error}
        </span>
      )}
    </div>
  );
}

/** Labelled group of checkboxes or radios. */
export function FieldGroup({ id: rawId, label, error, children }: { id: string; label: string; error?: string; children: ReactNode }) {
  const id = useScopedId(rawId);
  return (
    <fieldset className="enq__group" aria-describedby={errId(id, error)}>
      <legend className="enq__label">{label}</legend>
      {children}
      {error && (
        <span id={errId(id, error)} className="enq__error">
          {error}
        </span>
      )}
    </fieldset>
  );
}

export function TextField({
  id: rawId,
  name,
  label,
  error,
  type = "text",
  placeholder,
  autoComplete,
  defaultValue,
}: {
  id: string;
  name: string;
  label: string;
  error?: string;
  type?: string;
  placeholder?: string;
  autoComplete?: string;
  defaultValue?: string;
}) {
  const id = useScopedId(rawId);
  return (
    <Field id={rawId} label={label} error={error}>
      <input
        id={id}
        name={name}
        type={type}
        placeholder={placeholder}
        autoComplete={autoComplete}
        defaultValue={defaultValue}
        className="enq__input"
        aria-invalid={Boolean(error)}
        aria-describedby={errId(id, error)}
      />
    </Field>
  );
}

export function SelectField({
  id: rawId,
  name,
  label,
  error,
  options,
  groups,
  defaultValue = "",
  placeholder = "Choose one",
}: {
  id: string;
  name: string;
  label: string;
  error?: string;
  options?: (string | { value: string; label: string })[];
  groups?: { label: string; options: { value: string; label: string }[] }[];
  defaultValue?: string;
  placeholder?: string;
}) {
  const id = useScopedId(rawId);
  const opt = (o: string | { value: string; label: string }) =>
    typeof o === "string" ? (
      <option key={o} value={o}>
        {o}
      </option>
    ) : (
      <option key={o.value} value={o.value}>
        {o.label}
      </option>
    );
  return (
    <Field id={rawId} label={label} error={error}>
      <select
        id={id}
        name={name}
        defaultValue={defaultValue}
        className="enq__input enq__select"
        aria-invalid={Boolean(error)}
        aria-describedby={errId(id, error)}
      >
        <option value="" disabled>
          {placeholder}
        </option>
        {options?.map(opt)}
        {groups?.map((g) => (
          <optgroup key={g.label} label={g.label}>
            {g.options.map(opt)}
          </optgroup>
        ))}
      </select>
    </Field>
  );
}

export function TextAreaField({
  id: rawId,
  name,
  label,
  error,
  placeholder,
  defaultValue,
}: {
  id: string;
  name: string;
  label: string;
  error?: string;
  placeholder?: string;
  defaultValue?: string;
}) {
  const id = useScopedId(rawId);
  return (
    <Field id={rawId} label={label} error={error}>
      <textarea
        id={id}
        name={name}
        placeholder={placeholder}
        defaultValue={defaultValue}
        className="enq__input enq__textarea"
        aria-invalid={Boolean(error)}
        aria-describedby={errId(id, error)}
      />
    </Field>
  );
}

export function Row({ children }: { children: ReactNode }) {
  return <div className="enq__row">{children}</div>;
}

/** Hidden field that only bots fill in. */
export function Honeypot() {
  return (
    <div aria-hidden="true" className="absolute -left-[9999px]">
      <input name="website" tabIndex={-1} autoComplete="off" />
    </div>
  );
}

export function Consent({ error, defaultChecked }: { error?: string; defaultChecked?: boolean }) {
  const id = useScopedId("consent");
  return (
    <>
      <label className="enq__consent">
        <input
          name="consent"
          type="checkbox"
          defaultChecked={defaultChecked}
          aria-invalid={Boolean(error)}
          aria-describedby={errId(id, error)}
        />
        <span>
          I agree that CAD Institute may contact me and process my details as described in the <Link href="/privacy">privacy policy</Link>.
        </span>
      </label>
      {error && (
        <p id={errId(id, error)} className="enq__error">
          {error}
        </p>
      )}
    </>
  );
}

export function FormAlert({ state }: { state: EnquiryState }) {
  if (state.status !== "error" || !state.message) return null;
  return (
    <p role="alert" className="enq__alert">
      {state.message}
    </p>
  );
}

export function FormDone({ message }: { message?: string }) {
  return (
    <div className="enq__done" role="status">
      <CheckCircleIcon />
      <p className="text-[24px] font-semibold">{message}</p>
    </div>
  );
}
