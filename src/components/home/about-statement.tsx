import Image from "next/image";
import { ButtonLink } from "@/components/ui/button";
import { ScrollCharReveal } from "@/components/motion/scroll-char-reveal";
import { reveal } from "@/lib/reveal";

export function AboutStatement() {
  return (
    <section className="about">
      <div className="container-site">
        <div className="about__flex">
          <p className="about__label" {...reveal()}>
            About CAD Institute
          </p>
          <div {...reveal(100)}>
            <ScrollCharReveal className="about__statement">
              At CAD Institute, we believe technology is learned by building it. We are a practical technology and
              skills institution, training people to install, configure and troubleshoot the systems the future runs on,
              from telecom networks and smart buildings to robots and connected devices.
            </ScrollCharReveal>
          </div>
        </div>

        <div className="about__media">
          <div className="about__imgs">
            <Image
              src="/images/placeholder/team-testing-build.jpg"
              alt="Hands assembling electronics on a lit workbench"
              width={442}
              height={358}
              sizes="(min-width: 992px) 442px, 50vw"
              className="about__img about__img--first photo"
              {...reveal()}
            />
            <Image
              src="/images/placeholder/hands-wiring-laptop.jpg"
              alt="A microcontroller wired to a breadboard prototype"
              width={442}
              height={358}
              sizes="(min-width: 992px) 442px, 50vw"
              className="about__img photo"
              {...reveal(120)}
            />
          </div>
          <div className="about__aside" {...reveal(200)}>
            <p className="about__aside-text">One Facility, Three Ways to Grow</p>
            <ButtonLink href="/about">Learn More</ButtonLink>
          </div>
        </div>
      </div>
    </section>
  );
}
