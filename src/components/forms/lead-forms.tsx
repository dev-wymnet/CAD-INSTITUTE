"use client";

import { useActionState, useEffect, useRef } from "react";
import { submitApplication, submitContact, submitCorporate, submitRegistration } from "@/app/actions/leads";
import { enquiryInterests, type EnquiryState } from "@/lib/enquiry";
import {
  educationOptions,
  formatOptions,
  intakeOptions,
  locationOptions,
  participantOptions,
  referralOptions,
  scheduleOptions,
  timelineOptions,
} from "@/lib/form-options";
import { Consent, FieldGroup, FormAlert, FormDone, FormIds, Honeypot, Row, SelectField, TextAreaField, TextField } from "./fields";
import { cn } from "@/lib/utils";

const idle: EnquiryState = { status: "idle" };

type Lookup = (k: string) => string | undefined;

/**
 * State shared by every lead form. React resets a form after its action runs,
 * so a failed submit would wipe what the visitor typed: the action returns the
 * submitted values, the form remounts (new `key`) with them as defaults, and
 * focus moves to the first field that needs fixing.
 */
export function useLeadForm(action: (prev: EnquiryState, fd: FormData) => Promise<EnquiryState>) {
  const [state, formAction, pending] = useActionState(action, idle);
  const formRef = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state.status === "error") formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
  }, [state]);
  const e: Lookup = (k) => state.fieldErrors?.[k];
  const v: Lookup = (k) => {
    const x = state.values?.[k];
    return typeof x === "string" ? x : undefined;
  };
  const list = (k: string) => {
    const x = state.values?.[k];
    return Array.isArray(x) ? x : [];
  };
  return { state, pending, formAction, formRef, formKey: JSON.stringify(state.values ?? null), e, v, list };
}

function Submit({ pending, label, accent = false }: { pending: boolean; label: string; accent?: boolean }) {
  return (
    <button type="submit" className={cn("enq__submit", accent && "enq__submit--accent")} disabled={pending}>
      {pending ? "Sending…" : label}
    </button>
  );
}

function Contacts({ e, v }: { e: Lookup; v: Lookup }) {
  return (
    <Row>
      <TextField id="f-name" name="fullName" label="Full Name" autoComplete="name" placeholder="Type your full name" error={e("fullName")} defaultValue={v("fullName")} />
      <TextField id="f-phone" name="phone" type="tel" label="Phone / WhatsApp" autoComplete="tel" placeholder="+234 ..." error={e("phone")} defaultValue={v("phone")} />
    </Row>
  );
}

/** Skills programme enquiry / application (brief §10). */
export function ApplyForm({ programmes, defaultProgramme = "" }: { programmes: { value: string; label: string }[]; defaultProgramme?: string }) {
  const { state, pending, formAction, formRef, formKey, e, v } = useLeadForm(submitApplication);
  if (state.status === "success") return <FormDone message={state.message} />;
  return (
    <form key={formKey} ref={formRef} action={formAction} noValidate className="enq__form">
      <FormIds>
      <div className="enq__fields">
        <Contacts e={e} v={v} />
        <Row>
          <TextField id="f-email" name="email" type="email" label="Email Address (optional)" autoComplete="email" placeholder="Type your email" error={e("email")} defaultValue={v("email")} />
          <SelectField id="f-programme" name="programme" label="Programme of Interest" options={[...programmes, { value: "Not sure yet", label: "Not sure yet" }]} defaultValue={v("programme") ?? defaultProgramme} error={e("programme")} />
        </Row>
        <Row>
          <SelectField id="f-education" name="education" label="Educational Background" options={educationOptions} defaultValue={v("education")} error={e("education")} />
          <SelectField id="f-schedule" name="schedule" label="Preferred Schedule" options={scheduleOptions} defaultValue={v("schedule")} error={e("schedule")} />
        </Row>
        <Row>
          <SelectField id="f-intake" name="intake" label="Preferred Intake" options={intakeOptions} defaultValue={v("intake")} error={e("intake")} />
          <SelectField id="f-referral" name="referral" label="How Did You Hear About Us?" options={referralOptions} defaultValue={v("referral")} error={e("referral")} />
        </Row>
        <TextAreaField id="f-message" name="message" label="Anything Else? (optional)" placeholder="Tell us about your goals or any questions" error={e("message")} defaultValue={v("message")} />
        <Honeypot />
        <Consent error={e("consent")} defaultChecked={v("consent") === "on"} />
      </div>
      <FormAlert state={state} />
      </FormIds>
      <Submit pending={pending} label="Submit Application" accent />
    </form>
  );
}

/** CAD Tech Bootcamp registration; `defaultBootcamp` comes from ?bootcamp=. */
export function RegisterForm({
  groups,
  defaultBootcamp = "",
}: {
  groups: { label: string; options: { value: string; label: string }[] }[];
  defaultBootcamp?: string;
}) {
  const { state, pending, formAction, formRef, formKey, e, v } = useLeadForm(submitRegistration);
  if (state.status === "success") return <FormDone message={state.message} />;
  return (
    <form key={formKey} ref={formRef} action={formAction} noValidate className="enq__form">
      <FormIds>
      <div className="enq__fields">
        <Contacts e={e} v={v} />
        <Row>
          <TextField id="f-email" name="email" type="email" label="Email Address (optional)" autoComplete="email" placeholder="Type your email" error={e("email")} defaultValue={v("email")} />
          <SelectField id="f-bootcamp" name="bootcamp" label="Bootcamp" groups={groups} defaultValue={v("bootcamp") ?? defaultBootcamp} error={e("bootcamp")} />
        </Row>
        <Row>
          <SelectField id="f-format" name="format" label="Preferred Format" options={formatOptions} defaultValue={v("format")} error={e("format")} />
          <SelectField id="f-schedule" name="schedule" label="Preferred Schedule" options={scheduleOptions} defaultValue={v("schedule")} error={e("schedule")} />
        </Row>
        <Row>
          <SelectField id="f-education" name="education" label="Educational Background" options={educationOptions} defaultValue={v("education")} error={e("education")} />
          <SelectField id="f-intake" name="intake" label="Preferred Intake" options={intakeOptions} defaultValue={v("intake")} error={e("intake")} />
        </Row>
        <SelectField id="f-referral" name="referral" label="How Did You Hear About Us?" options={referralOptions} defaultValue={v("referral")} error={e("referral")} />
        <TextAreaField id="f-message" name="message" label="Notes (optional)" placeholder="Anything we should know before your cohort starts?" error={e("message")} defaultValue={v("message")} />
        <Honeypot />
        <Consent error={e("consent")} defaultChecked={v("consent") === "on"} />
      </div>
      <FormAlert state={state} />
      </FormIds>
      <Submit pending={pending} label="Register for This Bootcamp" accent />
    </form>
  );
}

/** Corporate & institutional training request (brief §7). */
export function CorporateForm({ sectors, areas }: { sectors: string[]; areas: string[] }) {
  const { state, pending, formAction, formRef, formKey, e, v, list } = useLeadForm(submitCorporate);
  if (state.status === "success") return <FormDone message={state.message} />;
  const chosen = list("areas");
  return (
    <form key={formKey} ref={formRef} action={formAction} noValidate className="enq__form">
      <FormIds>
      <div className="enq__fields">
        <Row>
          <TextField id="f-org" name="organisation" label="Organisation" autoComplete="organization" placeholder="Organisation name" error={e("organisation")} defaultValue={v("organisation")} />
          <SelectField id="f-sector" name="sector" label="Sector" options={[...sectors, "Other"]} defaultValue={v("sector")} error={e("sector")} />
        </Row>
        <Row>
          <TextField id="f-name" name="fullName" label="Contact Person" autoComplete="name" placeholder="Your full name" error={e("fullName")} defaultValue={v("fullName")} />
          <TextField id="f-role" name="role" label="Role (optional)" autoComplete="organization-title" placeholder="e.g. HR Manager" error={e("role")} defaultValue={v("role")} />
        </Row>
        <Row>
          <TextField id="f-phone" name="phone" type="tel" label="Phone / WhatsApp" autoComplete="tel" placeholder="+234 ..." error={e("phone")} defaultValue={v("phone")} />
          <TextField id="f-email" name="email" type="email" label="Work Email" autoComplete="email" placeholder="you@organisation.com" error={e("email")} defaultValue={v("email")} />
        </Row>
        <FieldGroup id="f-areas" label="Training Areas" error={e("areas")}>
          <div className="enq__checks">
            {areas.map((a, i) => (
              <label key={a} className="enq__check">
                {/* the first box carries the group's error state so focus can land on it */}
                <input type="checkbox" name="areas" value={a} defaultChecked={chosen.includes(a)} aria-invalid={i === 0 && Boolean(e("areas")) ? true : undefined} />
                {a}
              </label>
            ))}
          </div>
        </FieldGroup>
        <Row>
          <SelectField id="f-participants" name="participants" label="Number of Participants" options={participantOptions} defaultValue={v("participants")} error={e("participants")} />
          <SelectField id="f-location" name="location" label="Preferred Location" options={locationOptions} defaultValue={v("location")} error={e("location")} />
        </Row>
        <SelectField id="f-timeline" name="timeline" label="Timeline" options={timelineOptions} defaultValue={v("timeline")} error={e("timeline")} />
        <TextAreaField id="f-message" name="message" label="Training Goals (optional)" placeholder="What should your team be able to do after the training?" error={e("message")} defaultValue={v("message")} />
        <Honeypot />
        <Consent error={e("consent")} defaultChecked={v("consent") === "on"} />
      </div>
      <FormAlert state={state} />
      </FormIds>
      <Submit pending={pending} label="Request Corporate Training" />
    </form>
  );
}

/** General contact form; `defaultTopic` comes from ?topic=. */
export function ContactForm({ defaultTopic = "" }: { defaultTopic?: string }) {
  const { state, pending, formAction, formRef, formKey, e, v } = useLeadForm(submitContact);
  if (state.status === "success") return <FormDone message={state.message} />;
  const topics = Object.entries(enquiryInterests).map(([value, label]) => ({ value, label }));
  const initialTopic = topics.some((t) => t.value === defaultTopic) ? defaultTopic : "";
  return (
    <form key={formKey} ref={formRef} action={formAction} noValidate className="enq__form">
      <FormIds>
      <div className="enq__fields">
        <Contacts e={e} v={v} />
        <Row>
          <TextField id="f-email" name="email" type="email" label="Email Address (optional)" autoComplete="email" placeholder="Type your email" error={e("email")} defaultValue={v("email")} />
          <SelectField id="f-topic" name="topic" label="Your Message Is About" options={topics} defaultValue={v("topic") ?? initialTopic} error={e("topic")} />
        </Row>
        <TextAreaField id="f-message" name="message" label="Message" placeholder="How can we help?" error={e("message")} defaultValue={v("message")} />
        <Honeypot />
        <Consent error={e("consent")} defaultChecked={v("consent") === "on"} />
      </div>
      <FormAlert state={state} />
      </FormIds>
      <Submit pending={pending} label="Send Message" />
    </form>
  );
}
