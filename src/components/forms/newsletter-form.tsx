"use client";

import { useActionState } from "react";
import { subscribeNewsletter } from "@/app/actions/newsletter";
import type { EnquiryState } from "@/lib/enquiry";

const initial: EnquiryState = { status: "idle" };

/** Footer sign-up: email field with the submit button inset on the right. */
export function NewsletterForm() {
  const [state, action, pending] = useActionState(subscribeNewsletter, initial);

  if (state.status === "success") {
    return (
      <p role="status" className="footer__form text-accent">
        {state.message}
      </p>
    );
  }

  return (
    // remounts after a failed sign-up so the typed address stays (React resets forms after an action)
    <form key={state.values?.email as string | undefined} action={action} className="footer__form">
      <label htmlFor="footer-email" className="sr-only">
        Email address
      </label>
      <input id="footer-email" name="email" type="email" required placeholder="Your email" defaultValue={state.values?.email as string | undefined} className="footer__input" />
      <div aria-hidden="true" className="absolute -left-[9999px]">
        <input name="website" tabIndex={-1} autoComplete="off" />
      </div>
      <button type="submit" className="footer__submit" disabled={pending}>
        {pending ? "…" : "Subscribe"}
      </button>
      {state.status === "error" && (
        <p role="alert" className="mt-2 text-[14px] text-[#ff9a7a]">
          {state.message}
        </p>
      )}
    </form>
  );
}
