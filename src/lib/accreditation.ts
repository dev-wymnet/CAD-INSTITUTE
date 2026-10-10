import type { Programme } from "./types";

/**
 * The only place that decides what accreditation wording the public sees.
 *
 * Management's brief: never describe CAD as NBTE-accredited/approved or as
 * awarding NSQ qualifications without documentary evidence, and show
 * "Proposed NSQ Programme" / "Approval/Accreditation in Progress" only when
 * management has authorised it. Anything else renders no NSQ wording at all.
 */
export function accreditationLabel(programme: Pick<Programme, "accreditation">): string | null {
  const a = programme.accreditation;

  if (a.status === "approved") {
    if (!a.evidenceOnFile || !a.approvedTitle) return null;
    return a.nsqLevel ? `${a.approvedTitle} (NSQ Level ${a.nsqLevel})` : a.approvedTitle;
  }
  if (!a.managementAuthorized) return null;
  if (a.status === "proposed") return "Proposed NSQ Programme";
  if (a.status === "in_progress") return "Approval/Accreditation in Progress";
  return null;
}

/** Proposed qualification focus (which names an NSQ level) follows the same gate. */
export function publicQualificationFocus(programme: Programme): string | null {
  return accreditationLabel(programme) ? programme.proposedQualificationFocus : null;
}
