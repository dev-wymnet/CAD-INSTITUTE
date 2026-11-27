import Image from "next/image";
import Link from "next/link";
import { getSiteSettings } from "@/lib/data";
import type { SiteSettings } from "@/lib/types";
import type { ComponentType, SVGProps } from "react";
import { footerNav } from "@/content/navigation";
import { site } from "@/content/site";
import { reveal } from "@/lib/reveal";
import { RollText } from "@/components/ui/roll-text";
import { FacebookIcon, InstagramIcon, LinkedInIcon, XIcon, YouTubeIcon } from "@/components/ui/social-icons";
import { NewsletterForm } from "@/components/forms/newsletter-form";

// Evaluated once per build/server start, so the page itself stays static.
const YEAR = new Date().getFullYear();

const socials: { key: keyof SiteSettings["social"]; label: string; Icon: ComponentType<SVGProps<SVGSVGElement>> }[] = [
  { key: "facebook", label: "Facebook", Icon: FacebookIcon },
  { key: "x", label: "X", Icon: XIcon },
  { key: "instagram", label: "Instagram", Icon: InstagramIcon },
  { key: "linkedin", label: "LinkedIn", Icon: LinkedInIcon },
  { key: "youtube", label: "YouTube", Icon: YouTubeIcon },
];

export async function Footer() {
  const { social, portalUrl } = await getSiteSettings();
  // Go-live brief §12: the learning portal, once its link is set in the dashboard.
  const columns = footerNav.map((col) =>
    portalUrl && col.title === "Institute" ? { ...col, links: [{ label: "Student Login", href: portalUrl }, ...col.links] } : col,
  );
  return (
    <footer className="footer">
      <div className="container-site">
        <div className="footer__top">
          <div className="footer__left" {...reveal()}>
            <Link href="/" className="footer__brand" aria-label="CAD Institute of Technology, home">
              <Image src="/brand/cad-logo-on-dark.png" alt="CAD Institute of Technology" width={929} height={400} sizes="200px" />
            </Link>
            <h2 className="footer__title">Sign up for course updates.</h2>
            <NewsletterForm />
            <p className="footer__note">No spam. Just useful updates.</p>
          </div>

          <div className="footer__right">
            {columns.map((col, i) => (
              <div key={col.title} className="footer__col" {...reveal(i * 80)}>
                <p className="footer__col-title">{col.title}</p>
                <ul className="footer__links">
                  {col.links.map((link) => (
                    <li key={link.label}>
                      <Link href={link.href} className="footer__link roll-host">
                        <RollText text={link.label} />
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
            <div className="footer__col" {...reveal(240)}>
              <p className="footer__col-title">Social Media</p>
              <ul className="footer__social">
                {socials.map(({ key, label, Icon }) => {
                  const url = social[key];
                  const icons = (
                    <span>
                      <Icon />
                      <Icon />
                    </span>
                  );
                  return (
                    <li key={key}>
                      {url ? (
                        <a href={url} aria-label={label} className="footer__social-link">
                          {icons}
                        </a>
                      ) : (
                        <span className="footer__social-link" aria-disabled="true" title={`${label}: link coming soon`}>
                          {icons}
                        </span>
                      )}
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>
        </div>

        <div className="footer__line" {...reveal(0, "grow")} />
        <div className="footer__bottom" {...reveal()}>
          <Link href="/privacy">Privacy policy</Link>
          <p className="footer__copy">
            © {YEAR} {site.name} | <Link href="/credits">Photo credits</Link>
          </p>
          <Link href="/terms">Terms of Use</Link>
        </div>
      </div>

      <div className="footer__logo-wrap" aria-hidden="true">
        <svg className="footer__logo" viewBox="0 0 1340 290" {...reveal()}>
          <text
            x="0"
            y="262"
            textLength="1340"
            lengthAdjust="spacingAndGlyphs"
            fontSize="300"
            fontWeight="700"
            letterSpacing="-14"
            fill="rgb(255 255 255 / 0.05)"
            style={{ fontFamily: "var(--font-inter)" }}
          >
            CAD Institute
          </text>
        </svg>
      </div>
    </footer>
  );
}
