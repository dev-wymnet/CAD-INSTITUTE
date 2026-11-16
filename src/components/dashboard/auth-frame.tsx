import type { ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

/**
 * Sign-in, set-up and no-access screens: a photo panel with the brand beside
 * the form (a short banner above it on phones).
 */
export function AuthFrame({ children }: { children: ReactNode }) {
  return (
    <div className="dauth">
      <div className="dauth__side">
        <Image
          src="/images/placeholder/rack-technician.jpg"
          alt=""
          fill
          priority
          sizes="(min-width: 992px) 50vw, 100vw"
          className="dauth__photo"
        />
        <div className="dauth__side-inner">
          <p className="dauth__brand">
            <span className="dash__mark" aria-hidden="true" /> CAD Institute of Technology
          </p>
          <div className="dauth__pitch">
            <p className="dauth__kicker">Staff dashboard</p>
            <p className="dauth__headline">Build Your Foundation. Develop Your Skills. Shape Your Future.</p>
            <p className="dauth__sub">Enquiries, learners, fees, courses, the Digital Hub and the website, in one place.</p>
          </div>
        </div>
      </div>
      <div className="dauth__main">
        <div className="dauth__card">
          {children}
          <Link href="/" className="dauth__back">
            <ArrowLeft aria-hidden="true" /> Back to the website
          </Link>
        </div>
      </div>
    </div>
  );
}
