import type { Programme, QualificationType } from "./types";

/**
 * The only place that decides what accreditation wording the public sees.
 *
 * Skills programmes (the original brief): never describe CAD as
 * NBTE-accredited/approved or as awarding NSQ qualifications without
 * documentary evidence, and show "Proposed NSQ Programme" /
 * "Approval/Accreditation in Progress" only when management has authorised it.
 *
 * National Diploma (go-live brief §2): the ND's accreditation sentence is
 * proposed in the dashboard and shown only after management authorises it.
 *
 * Professional certificates (go-live brief §2): never NBTE wording, whatever
 * is stored (the database refuses it too).
 *
 * Anything else renders no accreditation wording at all.
 */
export function accreditationLabel(programme: Pick<Programme, "accreditation" | "qualificationType">): string | null {
  const a = programme.accreditation;
  const type = programme.qualificationType ?? "skills";

  if (type === "nd") {
    return a.managementAuthorized && a.wording?.trim() ? a.wording.trim() : null;
  }
  if (type === "professional_certificate") {
    const wording = a.managementAuthorized ? a.wording?.trim() : null;
    return wording && !/nbte/i.test(wording) ? wording : null;
  }

  if (a.status === "approved") {
    if (!a.evidenceOnFile || !a.approvedTitle) return null;
    return a.nsqLevel ? `${a.approvedTitle} (NSQ Level ${a.nsqLevel})` : a.approvedTitle;
  }
  if (!a.managementAuthorized) return null;
  if (a.status === "proposed") return "Proposed NSQ Programme";
  if (a.status === "in_progress") return "Approval/Accreditation in Progress";
  return null;
}

/** Proposed qualification focus (which names an NSQ level) follows the same gate; skills programmes only. */
export function publicQualificationFocus(programme: Programme): string | null {
  if ((programme.qualificationType ?? "skills") !== "skills") return null;
  return accreditationLabel(programme) ? programme.proposedQualificationFocus : null;
}

/** How each kind of qualification is named on the site. */
export const qualificationLabel: Record<QualificationType, string> = {
  nd: "National Diploma (ND)",
  professional_certificate: "Professional Certificate",
  skills: "Skills Programme",
};

/**
 * Who awards the ND or a certificate, as a [label, value] fact. Once an
 * administrator sets the awarding body it reads "Awarded by …"; until then it
 * names only the partner route stated in management's brief ("Offered
 * through …"). Skills programmes say nothing here: their awarding body belongs
 * to the NSQ approval wording above.
 */
export function awardingFact(programme: Pick<Programme, "accreditation" | "qualificationType">): [string, string] | null {
  const body = programme.accreditation.awardingBody?.trim();
  const type = programme.qualificationType ?? "skills";
  if (type === "skills") return null;
  if (body && !(type === "professional_certificate" && /nbte/i.test(body))) return ["Awarded by", body];
  return ["Offered through", type === "nd" ? "Our partner institution" : "Our partner institution in Canada"];
}

export const isQualification = (p: Pick<Programme, "qualificationType">) => (p.qualificationType ?? "skills") !== "skills";
