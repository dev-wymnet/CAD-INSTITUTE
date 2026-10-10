// WhatsApp links and reply templates (shared by server pages and browser components).

/** {first_name}, {interest}, {balance}… filled from the record; unknown ones are left for staff. */
export function fillTemplate(body: string, vars: Record<string, string>) {
  return body.replace(/\{(\w+)\}/g, (match, key: string) => {
    const v = vars[key] ?? (key === "course" ? vars.interest : key === "interest" ? vars.course : undefined);
    return v ? v : match;
  });
}

/** wa.me link for a Nigerian or international number typed into a form (null if it isn't a phone number). */
export function whatsappFor(phone: string | null | undefined, text?: string) {
  let digits = (phone ?? "").replace(/\D/g, "");
  if (digits.length === 11 && digits.startsWith("0")) digits = `234${digits.slice(1)}`;
  if (digits.length < 8) return null;
  return `https://wa.me/${digits}${text ? `?text=${encodeURIComponent(text)}` : ""}`;
}
