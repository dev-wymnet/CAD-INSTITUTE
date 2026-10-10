"use client";

import { useId } from "react";

/** Certificate code box (works without JavaScript: /verify/check redirects to the result). */
export function VerifyForm({ code = "" }: { code?: string }) {
  const id = useId();
  return (
    <form action="/verify/check" method="get" className="verify-form">
      <label htmlFor={id} className="sr-only">
        Certificate code
      </label>
      <input
        id={id}
        name="code"
        defaultValue={code}
        placeholder="CAD-XXXX-XXXX"
        autoComplete="off"
        autoCapitalize="characters"
        spellCheck={false}
        required
        maxLength={20}
        className="verify-form__input"
      />
      <button type="submit" className="verify-form__submit">
        Check
      </button>
    </form>
  );
}
