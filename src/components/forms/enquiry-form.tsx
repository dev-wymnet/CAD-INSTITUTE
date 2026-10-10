"use client";

import Link from "next/link";
import { submitEnquiry } from "@/app/actions/enquiries";
import { enquiryInterests } from "@/lib/enquiry";
import { CheckCircleIcon } from "@/components/ui/icons";
import { cn } from "@/lib/utils";
import { useLeadForm } from "./lead-forms";

/** Contact-page style form: 20px labels over 64px light-grey fields. */
export function EnquiryForm() {
  const { state, pending, formAction, formRef, formKey, e: err, v } = useLeadForm(submitEnquiry);

  if (state.status === "success") {
    return (
      <div className="enq__done" role="status">
        <CheckCircleIcon />
        <p className="text-[24px] font-semibold">{state.message}</p>
      </div>
    );
  }

  return (
    <form key={formKey} ref={formRef} action={formAction} noValidate className="enq__form">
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
          <Field id="enq-interest" label="I'm Interested In" error={err("interest")}>
            <select id="enq-interest" name="interest" defaultValue={v("interest") ?? ""} className="enq__input enq__select" aria-invalid={Boolean(err("interest"))}>
              <option value="" disabled>
                Choose one
              </option>
              {Object.entries(enquiryInterests).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </Field>
        </div>
        <Field id="enq-message" label="Message (optional)" error={err("message")}>
          <textarea id="enq-message" name="message" placeholder="Tell us what you'd like to learn or need help with" defaultValue={v("message")} className="enq__input enq__textarea" />
        </Field>

        <div aria-hidden="true" className="absolute -left-[9999px]">
          <input name="website" tabIndex={-1} autoComplete="off" />
        </div>

        <label className="enq__consent">
          <input name="consent" type="checkbox" defaultChecked={v("consent") === "on"} aria-invalid={Boolean(err("consent"))} />
          <span>
            I agree that CAD Institute may contact me about my enquiry and process my details as described in the{" "}
            <Link href="/privacy">privacy policy</Link>.
          </span>
        </label>
        {err("consent") && <p className="enq__error">{err("consent")}</p>}
      </div>

      {state.status === "error" && state.message && (
        <p role="alert" className="enq__alert">
          {state.message}
        </p>
      )}

      <button type="submit" className={cn("enq__submit")} disabled={pending}>
        {pending ? "Sending…" : "Send Enquiry"}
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
