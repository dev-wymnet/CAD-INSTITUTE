"use client";

import { useActionState, useId, useState } from "react";
import { Eye, EyeOff, Loader2 } from "lucide-react";
import type { FormState } from "@/lib/dashboard/form-state";
import { enquiryStatusOptions, enquiryTypeOptions, sourceOptions, type Option } from "@/lib/dashboard/options";
import { Checkbox, FormMessage, Input, Select, StateForm, TextArea } from "./controls";
import { GalleryField } from "./fields";

type Action = (prev: FormState, fd: FormData) => Promise<FormState>;
const idle: FormState = { status: "idle" };

/* ---------------- signing in & first-run setup ---------------- */

export function LoginForm({ action, next }: { action: Action; next: string }) {
  const [state, formAction, pending] = useActionState(action, idle);
  const [show, setShow] = useState(false);
  const id = useId();
  return (
    <form action={formAction} className="dform dauth__form" noValidate>
      <FormMessage state={state} />
      <input type="hidden" name="next" value={state.values?.next ?? next} />
      <div className="dfield">
        <label htmlFor={`${id}email`}>Email</label>
        <input id={`${id}email`} name="email" type="email" className="dinput" autoComplete="username" defaultValue={state.values?.email} required />
      </div>
      <div className="dfield">
        <label htmlFor={`${id}password`}>Password</label>
        <div className="dauth__password">
          <input id={`${id}password`} name="password" type={show ? "text" : "password"} className="dinput" autoComplete="current-password" required />
          <button type="button" className="dauth__reveal" onClick={() => setShow((v) => !v)} aria-label={show ? "Hide password" : "Show password"} aria-pressed={show}>
            {show ? <EyeOff aria-hidden="true" /> : <Eye aria-hidden="true" />}
          </button>
        </div>
      </div>
      <button type="submit" className="dbtn dbtn--accent dbtn--block" disabled={pending}>
        {pending && <Loader2 className="animate-spin" aria-hidden="true" />}
        {pending ? "Signing in…" : "Sign in"}
      </button>
    </form>
  );
}

export function SetupForm({ action }: { action: Action }) {
  return (
    <StateForm action={action} submit="Create administrator account">
      {(state) => (
        <>
          <Input name="name" label="Your name" state={state} autoComplete="name" required />
          <Input name="email" label="Email" type="email" state={state} autoComplete="username" required />
          <Input name="password" label="Password" type="password" state={state} autoComplete="new-password" help="At least 10 characters." required />
          <Input name="confirm" label="Repeat password" type="password" state={state} autoComplete="new-password" required />
        </>
      )}
    </StateForm>
  );
}

/* ---------------- my account ---------------- */

export function PasswordForm({ action }: { action: Action }) {
  return (
    <StateForm action={action} submit="Change password">
      {(state) => (
        <div className="dform__grid">
          <Input name="password" label="New password" type="password" state={state} autoComplete="new-password" help="At least 10 characters." half />
          <Input name="confirm" label="Repeat new password" type="password" state={state} autoComplete="new-password" half />
        </div>
      )}
    </StateForm>
  );
}

export function NameForm({ action, name }: { action: Action; name: string }) {
  return (
    <StateForm action={action} submit="Save name">
      {(state) => <Input name="name" label="Your name" state={state} defaultValue={name} autoComplete="name" help="Shown to colleagues and in the change history." />}
    </StateForm>
  );
}

/* ---------------- settings ---------------- */

export function SiteSettingsForm({ action, values }: { action: Action; values: Record<string, string> }) {
  return (
    <StateForm action={action} submit="Save">
      {(state) => (
        <>
          <section className="dform__section">
            <h2 className="dform__section-title">Contact details</h2>
            <p className="dform__section-note">Shown on the Contact page, in the footer, on enquiry forms and on every WhatsApp button.</p>
            <div className="dform__grid">
              <Input name="whatsapp" label="WhatsApp number" state={state} defaultValue={values.whatsapp} placeholder="e.g. 0803 123 4567" help="Visitors' WhatsApp buttons open a chat with this number." half />
              <Input name="phone" label="Phone (as shown)" state={state} defaultValue={values.phone} placeholder="e.g. +234 803 123 4567" half />
              <Input name="email" label="Email" type="email" state={state} defaultValue={values.email} half />
              <Input name="hours" label="Opening hours" state={state} defaultValue={values.hours} placeholder="e.g. Mon–Sat, 8am–6pm" half />
              <Input name="address" label="Address" state={state} defaultValue={values.address} help="The confirmed Abuja address. The Visit CAD Institute map is drawn from it." />
              <Input name="map_url" label="Google Maps link" type="url" state={state} defaultValue={values.map_url} placeholder="https://maps.google.com/…" help="Drop a pin on the institute in Google Maps, choose Share and paste the full link here (after opening it once, so the address bar shows the @ coordinates). The map then shows the exact spot, and “Get Directions” uses it." />
            </div>
          </section>
          <section className="dform__section">
            <h2 className="dform__section-title">Visit CAD Institute</h2>
            <p className="dform__section-note">
              Authentic photographs of the classrooms and facilities, shown in the Visit CAD Institute section on the homepage and Contact page. The
              photo strip stays hidden until at least one is added.
            </p>
            <GalleryField name="facility_photos" defaultValue={values.facility_photos} folder="facilities" />
          </section>
          <section className="dform__section">
            <h2 className="dform__section-title">Student Login</h2>
            <p className="dform__section-note">
              The CAD learning portal (Control 53). The Student Login button appears in the website header and footer once this link is set.
            </p>
            <div className="dform__grid">
              <Input name="portal_url" label="Learning portal link" type="url" state={state} defaultValue={values.portal_url} placeholder="https://…" />
            </div>
          </section>
          <section className="dform__section">
            <h2 className="dform__section-title">Announcement</h2>
            <p className="dform__section-note">
              A short message shown at the bottom of every page (visitors can close it), e.g. “Registration for the January cohorts is now open”.
            </p>
            <div className="dform__grid">
              <Checkbox name="announcement_on" label="Show the announcement" state={state} defaultChecked={values.announcement_on === "true"} />
              <Input name="announcement_text" label="Message" state={state} defaultValue={values.announcement_text} maxLength={160} help="Up to 160 characters." />
              <Input name="announcement_link" label="Link (optional)" state={state} defaultValue={values.announcement_link} placeholder="e.g. /bootcamps" half />
              <Input name="announcement_until" label="Hide automatically after" type="date" state={state} defaultValue={values.announcement_until} help="Optional." half />
            </div>
          </section>
          <section className="dform__section">
            <h2 className="dform__section-title">Social media</h2>
            <p className="dform__section-note">Full profile links. Empty ones stay hidden in the footer.</p>
            <div className="dform__grid">
              <Input name="facebook" label="Facebook" type="url" state={state} defaultValue={values.facebook} half />
              <Input name="instagram" label="Instagram" type="url" state={state} defaultValue={values.instagram} half />
              <Input name="x" label="X (Twitter)" type="url" state={state} defaultValue={values.x} half />
              <Input name="linkedin" label="LinkedIn" type="url" state={state} defaultValue={values.linkedin} half />
              <Input name="youtube" label="YouTube" type="url" state={state} defaultValue={values.youtube} half />
              <Input name="tiktok" label="TikTok" type="url" state={state} defaultValue={values.tiktok} half />
            </div>
          </section>
        </>
      )}
    </StateForm>
  );
}

export function OfficeSettingsForm({ action, values }: { action: Action; values: Record<string, string> }) {
  return (
    <StateForm action={action} submit="Save receipt & certificate details">
      {(state) => (
        <div className="dform__grid">
          <TextArea name="payment_details" label="How to pay (printed on receipts)" state={state} defaultValue={values.payment_details} rows={3} placeholder="e.g. Bank: …  Account name: CAD Institute of Technology  Account number: …" />
          <TextArea name="receipt_note" label="Note at the bottom of receipts" state={state} defaultValue={values.receipt_note} rows={2} placeholder="e.g. Fees are non-refundable once training starts." />
          <Input name="certificate_signatory" label="Certificate signed by" state={state} defaultValue={values.certificate_signatory} placeholder="Full name" half />
          <Input name="certificate_signatory_title" label="Their title" state={state} defaultValue={values.certificate_signatory_title} placeholder="e.g. Director" half />
        </div>
      )}
    </StateForm>
  );
}

/* ---------------- team & roles ---------------- */

export function AddStaffForm({ action, roles }: { action: Action; roles: Option[] }) {
  return (
    <StateForm action={action} submit="Add staff member">
      {(state) => (
        <div className="dform__grid">
          <Input name="name" label="Name" state={state} half required />
          <Input name="email" label="Email" type="email" state={state} half required />
          <Select name="role" label="Role" state={state} options={roles} defaultValue="editor" half />
          <Input
            name="password"
            label="Temporary password"
            type="password"
            state={state}
            autoComplete="new-password"
            help="At least 10 characters. Share it privately; they can change it under My account."
            half
            required
          />
        </div>
      )}
    </StateForm>
  );
}

export function StaffRoleForm({ action, role, roles }: { action: Action; role: string; roles: Option[] }) {
  const [state, formAction, pending] = useActionState(action, idle);
  return (
    <form action={formAction} className="dinline">
      <select name="role" className="dinput dinput--sm" defaultValue={role} aria-label="Role">
        {roles.map((r) => (
          <option key={r.value} value={r.value}>
            {r.label}
          </option>
        ))}
      </select>
      <button type="submit" className="dbtn dbtn--ghost dbtn--sm" disabled={pending}>
        {pending ? "Saving…" : "Change"}
      </button>
      {state.message && <span className={state.status === "error" ? "dfield__error" : "dfield__help"}>{state.message}</span>}
    </form>
  );
}

export function ResetPasswordForm({ action }: { action: Action }) {
  const [state, formAction, pending] = useActionState(action, idle);
  return (
    <form action={formAction} className="dinline">
      <input name="password" type="password" className="dinput dinput--sm" placeholder="New password" autoComplete="new-password" aria-label="New password" />
      <button type="submit" className="dbtn dbtn--ghost dbtn--sm" disabled={pending}>
        {pending ? "Saving…" : "Set password"}
      </button>
      {state.message && <span className={state.status === "error" ? "dfield__error" : "dfield__help"}>{state.message}</span>}
    </form>
  );
}

export function RoleForm({ action, label, description, submit }: { action: Action; label?: string; description?: string; submit: string }) {
  return (
    <StateForm action={action} submit={submit}>
      {(state) => (
        <div className="dform__grid">
          <Input name="label" label="Role name" state={state} defaultValue={label} placeholder="e.g. Front desk" half required />
          <Input name="description" label="What they do" state={state} defaultValue={description} placeholder="e.g. Takes walk-in enquiries and records payments" half />
        </div>
      )}
    </StateForm>
  );
}

export type AreaRow = { key: string; label: string; description: string; section: string };

/** One role's permissions: each area hidden, view-only or editable. */
export function RoleAccessForm({ action, areas, levels }: { action: Action; areas: AreaRow[]; levels: Record<string, string> }) {
  const [state, formAction, pending] = useActionState(action, idle);
  const sections = [...new Set(areas.map((a) => a.section))];
  return (
    <form action={formAction} className="dform">
      <FormMessage state={state} />
      <div className="daccess">
        {sections.map((section) => (
          <fieldset key={section} className="daccess__group">
            <legend>{section}</legend>
            {areas
              .filter((a) => a.section === section)
              .map((a) => (
                <div key={a.key} className="daccess__row">
                  <div>
                    <strong>{a.label}</strong>
                    <span className="dfield__help">{a.description}</span>
                  </div>
                  <div className="dsegment" role="radiogroup" aria-label={a.label}>
                    {[
                      { value: "", label: "No access" },
                      { value: "view", label: "View" },
                      { value: "edit", label: "Edit" },
                    ].map((l) => (
                      <label key={l.value} className="dsegment__option">
                        <input type="radio" name={`area_${a.key}`} value={l.value} defaultChecked={(levels[a.key] ?? "") === l.value} />
                        <span>{l.label}</span>
                      </label>
                    ))}
                  </div>
                </div>
              ))}
          </fieldset>
        ))}
      </div>
      <div className="dform__actions">
        <button type="submit" className="dbtn dbtn--accent" disabled={pending}>
          {pending && <Loader2 className="animate-spin" aria-hidden="true" />}
          {pending ? "Saving…" : "Save permissions"}
        </button>
      </div>
    </form>
  );
}

/* ---------------- enquiries ---------------- */

export function EnquiryFollowUpForm({ action, values, staff }: { action: Action; values: Record<string, string>; staff: Option[] }) {
  return (
    <StateForm action={action} submit="Save">
      {(state) => (
        <div className="dform__grid">
          <Select name="status" label="Status" state={state} options={enquiryStatusOptions} defaultValue={values.status} half />
          <Select name="assigned_to" label="Handled by" state={state} options={staff} empty="Nobody yet" defaultValue={values.assigned_to} half />
          <Input name="follow_up_on" label="Follow up on" type="date" state={state} defaultValue={values.follow_up_on} help="Shows on the overview when it's due." half />
          <TextArea name="note" label="Add a note (optional)" state={state} rows={3} placeholder="Calls made, what was agreed, next steps…" help="Notes are added to the history below with your name and the time." />
        </div>
      )}
    </StateForm>
  );
}

export function LogEnquiryForm({ action }: { action: Action }) {
  return (
    <StateForm action={action} submit="Save enquiry">
      {(state) => (
        <div className="dform__grid">
          <Input name="full_name" label="Name" state={state} autoComplete="off" half required />
          <Input name="phone" label="Phone / WhatsApp" type="tel" state={state} half required />
          <Input name="email" label="Email" type="email" state={state} half />
          <Select name="type" label="About" state={state} options={enquiryTypeOptions} empty="Choose…" half />
          <Select name="source" label="How they got in touch" state={state} options={sourceOptions.filter((o) => o.staff)} empty="Choose…" half />
          <TextArea name="message" label="What they asked" state={state} rows={4} />
        </div>
      )}
    </StateForm>
  );
}

export function NoteForm({ action }: { action: Action }) {
  return (
    <StateForm action={action} submit="Add note" className="dform dnote">
      {(state) => <TextArea name="note" label="Add a note" state={state} rows={2} placeholder="e.g. Called, will visit on Monday" maxLength={4000} />}
    </StateForm>
  );
}
