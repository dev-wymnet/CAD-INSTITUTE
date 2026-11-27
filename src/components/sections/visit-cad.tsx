import Image from "next/image";
import { Clock, MapPin, Navigation } from "lucide-react";
import { getSiteSettings } from "@/lib/data";
import { whatsappLink } from "@/content/site";
import { SplitHead } from "@/components/sections/blocks";
import { Marquee } from "@/components/ui/marquee";
import { WhatsAppIcon } from "@/components/ui/social-icons";
import { reveal } from "@/lib/reveal";

/** "lat,lng" from a Google Maps link, when it has them. */
function coordinates(url: string | null): string | null {
  if (!url) return null;
  const m = url.match(/@(-?\d{1,2}\.\d+),(-?\d{1,3}\.\d+)/) ?? url.match(/[?&](?:q|query|ll)=(-?\d{1,2}\.\d+),\s*(-?\d{1,3}\.\d+)/);
  return m ? `${m[1]},${m[2]}` : null;
}

/**
 * Go-live brief §8: "Visit CAD Institute". The address, opening hours and
 * facility photos come from dashboard → Settings, so nothing unconfirmed is
 * shown: the map appears once the address is set, the photo strip once
 * authentic photos are uploaded.
 */
export async function VisitCad({ className = "pb-[var(--g-6xl)]" }: { className?: string }) {
  const { contact: c, facilityPhotos } = await getSiteSettings();
  // Map: the exact pin when the Google Maps link in Settings carries coordinates
  // (".../@9.05,7.42,17z" or "?q=9.05,7.42"); otherwise the address, with
  // "Nigeria" added so Google doesn't match similarly named places elsewhere.
  const pin = coordinates(c.mapUrl);
  const place = c.address ? (/nigeria/i.test(c.address) ? c.address : `${c.address}, Nigeria`) : null;
  const query = pin ?? place;
  const mapSrc = query ? `https://www.google.com/maps?q=${encodeURIComponent(query)}&z=${pin ? 17 : 15}&output=embed` : null;
  const directions = c.mapUrl ?? (place ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(place)}` : null);

  return (
    <section className={className} id="visit">
      <div className="container-site">
        <SplitHead
          title="Visit CAD Institute"
          text="See our classrooms, labs and facilities in Abuja, meet the team and ask your questions in person."
        />

        <div className="visit">
          <div className="visit__info" {...reveal()}>
            <ul className="visit__list">
              <li>
                <span className="enq__contact-icon">
                  <MapPin aria-hidden="true" strokeWidth={1.7} />
                </span>
                <span>
                  <span className="enq__contact-label block">Address</span>
                  <span className="enq__contact-value block">{c.address ?? "Our Abuja address will be published here soon."}</span>
                </span>
              </li>
              {c.hours && (
                <li>
                  <span className="enq__contact-icon">
                    <Clock aria-hidden="true" strokeWidth={1.7} />
                  </span>
                  <span>
                    <span className="enq__contact-label block">Opening hours</span>
                    <span className="enq__contact-value block">{c.hours}</span>
                  </span>
                </li>
              )}
            </ul>
            <div className="visit__actions">
              {directions && (
                <a href={directions} className="btn-ghost visit__btn" target="_blank" rel="noopener noreferrer">
                  <Navigation aria-hidden="true" strokeWidth={1.8} />
                  Get Directions
                </a>
              )}
              <a href={whatsappLink("Hello CAD Institute, I'd like to arrange a visit.", c.whatsapp)} className="wa-btn visit__wa">
                <WhatsAppIcon />
                Arrange a Visit
              </a>
            </div>
          </div>

          <div className="visit__map" {...reveal(120)}>
            {mapSrc ? (
              <iframe
                src={mapSrc}
                title="Map showing the location of CAD Institute of Technology"
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                allowFullScreen
              />
            ) : (
              <div className="visit__map-empty">
                <MapPin aria-hidden="true" strokeWidth={1.4} />
                <p>The location map appears once our confirmed address is published.</p>
              </div>
            )}
          </div>
        </div>

        {facilityPhotos.length > 0 && (
          <div className="strip visit__photos" {...reveal()}>
            <Marquee duration={Math.max(24, facilityPhotos.length * 6)}>
              {facilityPhotos.map((src, i) => (
                <Image key={src} src={src} alt={`CAD Institute facilities, photo ${i + 1}`} width={382} height={260} className="strip__img photo" />
              ))}
            </Marquee>
          </div>
        )}
      </div>
    </section>
  );
}
