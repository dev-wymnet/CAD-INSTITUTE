"use client";

import Link from "next/link";
import { submitEnquiry } from "@/app/actions/enquiries";
import { enquiryInterests, PROGRAMME_INTEREST } from "@/lib/enquiry";
import { CheckCircleIcon } from "@/components/ui/icons";
import { cn } from "@/lib/utils";
import { useLeadForm } from "./lead-forms";

export type ProgrammeChoice = { title: string; group: string };

/**
 * "Request Programme Details" (go-live brief §9): contact-page style form,
 * 20px labels over 64px light-grey fields. Visitors can name the ND, a
 * certificate or a programme directly; anything else uses the enquiry types.
 */
export function EnquiryForm({
  programmes = [],
  defaultInterest = "",
  source = "homepage",
}: {
  programmes?: ProgrammeChoice[];
  defaultInterest?: string;
  source?: "homepage" | "contact";
}) {
  const { state, pending, formAction, formRef, formKey, e: err, v } = useLeadForm(submitEnquiry);

  if (state.status === "success") {
    return (
      <div className="enq__done" role="status">
        <CheckCircleIcon />
        <p className="text-[24px] font-semibold">{state.message}</p>
      </div>
    );
  }

  const groups = [...new Set(programmes.map((p) => p.group))];
  const known = new Set([...Object.keys(enquiryInterests), ...programmes.map((p) => PROGRAMME_INTEREST + p.title)]);
  const initial = known.has(defaultInterest) ? defaultInterest : "";

  return (
    <form key={formKey} ref={formRef} action={formAction} noValidate className="enq__form">
      <input type="hidden" name="source" value={source} />
      <div className="enq__fields">
        <div className="enq__row">
          <Field id="enq-name" label="Full Name" error={err("fullName")}>
            <input id="enq-name" name="fullName" autoComplete="name" placeholder="Type your full name" defaultValue={v("fullName")} className="enq__input" aria-invalid={Boolean(err("fullName"))} />
          </Field>
          <Field id="enq-phone" label="Phone / WhatsApp" error={err("phone")}>
            <input id="enq-phone" name="phone" type="tel" autoComplete="tel" placeholder="+234 ..." defaultValue={v("phone")} className="enq__input" aria-invalid={Boolean(err("phone"))} />
          </Field>
        </div>
        <div className="enq__row">
          <Field id="enq-email" label="Email Address (optional)" error={err("email")}>
            <input id="enq-email" name="email" type="email" autoComplete="email" placeholder="Type your email" defaultValue={v("email")} className="enq__input" aria-invalid={Boolean(err("email"))} />
          </Field>
          <Field id="enq-interest" label="Send Me Details About" error={err("interest")}>
            <select id="enq-interest" name="interest" defaultValue={v("interest") ?? initial} className="enq__input enq__select" aria-invalid={Boolean(err("interest"))}>
              <option value="" disabled>
                Choose one
              </option>
              {groups.map((group) => (
                <optgroup key={group} label={group}>
                  {programmes
                    .filter((p) => p.group === group)
                    .map((p) => (
                      <option key={p.title} value={PROGRAMME_INTEREST + p.title}>
                        {p.title}
                      </option>
                    ))}
                </optgroup>
              ))}
              <optgroup label={programmes.length ? "Something else" : "Choose a topic"}>
                {Object.entries(enquiryInterests).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </optgroup>
            </select>
          </Field>
        </div>
        <Field id="enq-message" label="Message (optional)" error={err("message")}>
          <textarea id="enq-message" name="message" placeholder="Anything you'd like us to include, e.g. fees, start dates or entry requirements" defaultValue={v("message")} className="enq__input enq__textarea" />
        </Field>

        <div aria-hidden="true" className="absolute -left-[9999px]">
          <input name="website" tabIndex={-1} autoComplete="off" />
        </div>

        <label className="enq__consent">
          <input name="consent" type="checkbox" defaultChecked={v("consent") === "on"} aria-invalid={Boolean(err("consent"))} />
          <span>
            I agree that CAD Institute may contact me about my enquiry and process my details as described in the{" "}
            <Link href="/privacy">privacy notice</Link>.
          </span>
        </label>
        {err("consent") && <p className="enq__error">{err("consent")}</p>}
        <p className="enq__privacy">
          We use these details only to answer your request. We never sell them, and you can ask us to delete them at any time.{" "}
          <Link href="/privacy">Read our privacy notice</Link>.
        </p>
      </div>

      {state.status === "error" && state.message && (
        <p role="alert" className="enq__alert">
          {state.message}
        </p>
      )}

      <button type="submit" className={cn("enq__submit")} disabled={pending}>
        {pending ? "Sending…" : "Request Details"}
      </button>
    </form>
  );
}

function Field({ id, label, error, children }: { id: string; label: string; error?: string; children: React.ReactNode }) {
  return (
    <div className="enq__field">
      <label htmlFor={id} className="enq__label">
        {label}
      </label>
      {children}
      {error && <span className="enq__error">{error}</span>}
    </div>
  );
}
