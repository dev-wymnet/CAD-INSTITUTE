import { whatsappLink } from "@/content/site";
import { getSiteSettings } from "@/lib/data";
import { WhatsAppIcon } from "@/components/ui/social-icons";

/** Floating WhatsApp enquiry button (brief §15). Falls back to /contact until a number is set. */
export async function WhatsAppFab() {
  const { contact } = await getSiteSettings();
  return (
    <a
      href={whatsappLink("Hello CAD Institute, I'd like to make an enquiry.", contact.whatsapp)}
      aria-label="Chat with CAD Institute on WhatsApp"
      className="wa-fab"
    >
      <WhatsAppIcon />
      <span className="wa-fab__label">Chat on WhatsApp</span>
    </a>
  );
}
