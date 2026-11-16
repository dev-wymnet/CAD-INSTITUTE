import type { Metadata } from "next";
import { getProjects } from "@/lib/data";
import { projectCategoryLabel } from "@/lib/labels";
import type { ProjectCategory } from "@/lib/types";
import Image from "next/image";
import Link from "next/link";
import type { CSSProperties } from "react";
import { Camera, Clapperboard, Trophy } from "lucide-react";
import { Backdrop } from "@/components/sections/backdrop";
import { FeatureCards, ImageRows, SplitHead } from "@/components/sections/blocks";
import { DarkBand } from "@/components/sections/rich";
import { LiveBackground } from "@/components/motion/live-background";
import { PhotoGallery } from "@/components/motion/photo-gallery";
import { TiltOnScroll } from "@/components/motion/tilt-on-scroll";
import { BubbleArea } from "@/components/motion/bubble-area";
import { ButtonLink } from "@/components/ui/button";
import { ArrowIcon } from "@/components/ui/icons";
import { CtaRibbons } from "@/components/home/cta-ribbons";
import { inView, reveal } from "@/lib/reveal";

export const metadata: Metadata = {
  title: "Projects Built at CAD",
  description:
    "Applications, AI projects, cybersecurity exercises, robots, IoT devices and network projects built by CAD Institute learners.",
};

const titleImages = [
  "/images/placeholder/desktop-robot-arm.jpg",
  "/images/placeholder/pcb-green.jpg",
  "/images/placeholder/raspberry-pi-case.jpg",
  "/images/placeholder/3d-printer-printing.jpg",
];

// Brief §13 showcase categories. Real projects are added from the dashboard
// as learners complete them; until then each category explains what's coming.
const categories: { key: ProjectCategory; title: string; sub: string; image: string; href: string }[] = [
  // Go-live brief §5: the practical work in the ND and the professional certificates.
  { key: "software", title: "Apps & Software", sub: "ND in Computer Science", image: "/images/placeholder/code-monitors.jpg", href: "/programmes/nd-computer-science" },
  { key: "ai", title: "AI Projects", sub: "Professional Certificate in Artificial Intelligence", image: "/images/placeholder/ai-chip.jpg", href: "/programmes/professional-certificate-artificial-intelligence" },
  { key: "cybersecurity", title: "Cybersecurity Exercises", sub: "Professional Certificate in Cybersecurity", image: "/images/placeholder/smart-lock-app.jpg", href: "/programmes/professional-certificate-cybersecurity" },
  { key: "robots", title: "Student Robots", sub: "Robotics & Embedded Systems", image: "/images/placeholder/robot-car-arduino.jpg", href: "/programmes/robotics-embedded-systems" },
  { key: "smart-home", title: "Smart-Home Projects", sub: "Smart Infrastructure & IoT", image: "/images/placeholder/smart-thermostat-app.jpg", href: "/programmes/smart-infrastructure-iot" },
  { key: "iot", title: "IoT Devices", sub: "Sensors, controllers & dashboards", image: "/images/placeholder/pi-display-laptop.jpg", href: "/programmes/smart-infrastructure-iot" },
  { key: "telecom", title: "Telecom & Network Projects", sub: "Telecommunications & Network Infrastructure", image: "/images/placeholder/fibre-patch-panel.jpg", href: "/programmes/telecommunications-networks" },
  { key: "embedded", title: "Embedded Systems", sub: "Microcontrollers & firmware", image: "/images/placeholder/arduino-wired.jpg", href: "/programmes/robotics-embedded-systems" },
];

export default async function ProjectsPage() {
  const projects = await getProjects();
  const countIn = (key: ProjectCategory) => projects.filter((p) => p.category === key).length;
  return (
    <>
      <section className="ihero pt-[var(--g-7xl)] pb-[var(--g-6xl)]">
        <Backdrop variant="inner" />
        <LiveBackground variant="dots" className="ihero__live" />
        <div className="container-site ihero__inner">
          <h1 className="areas__top areas__title text-white" aria-label="What we build">
            <span className="block" aria-hidden="true" {...reveal()}>
              What We
            </span>
            <span className="areas__title-row" aria-hidden="true" {...reveal(100)}>
              <span>Bu</span>
              <span className="areas__media" {...inView}>
                {titleImages.map((src, i) => (
                  <Image key={src} src={src} alt="" fill sizes="360px" className="areas__media-img" style={{ "--i": i } as CSSProperties} />
                ))}
                <span className="areas__media-mark" />
              </span>
              <span>ild</span>
            </span>
          </h1>
          <p className="ihero__details mx-auto mt-6" {...reveal(200)}>
            Applications, AI projects, security exercises, robots and connected devices designed, built and tested by CAD
            Institute learners.
          </p>
        </div>
      </section>

      <section className="areas pt-[var(--g-6xl)]">
        <div className="container-site">
          <div className="areas__list !mt-0">
            {categories.map((c, i) => (
              <div key={c.title} className="areas__item">
                <TiltOnScroll className="area-card">
                  <BubbleArea label="Explore" className="area-card__media">
                    <Link href={c.href} aria-label={c.title} className="absolute inset-0">
                      <Image
                        src={c.image}
                        alt=""
                        fill
                        sizes="(min-width: 1390px) 1360px, 100vw"
                        loading={i === 0 ? "eager" : undefined}
                        className="photo"
                      />
                    </Link>
                  </BubbleArea>
                  <div className="area-card__meta">
                    <div className="area-card__left">
                      <Link href={c.href} className="area-card__name">
                        {c.title}
                      </Link>
                      <span className="area-card__sub">{c.sub}</span>
                    </div>
                    <span className="area-card__label">
                      {countIn(c.key) ? `${countIn(c.key)} project${countIn(c.key) === 1 ? "" : "s"} below` : "Showcase opens with our first cohort"}
                    </span>
                  </div>
                </TiltOnScroll>
              </div>
            ))}
          </div>
          <div className="areas__more" {...reveal()}>
            <ButtonLink href="/programmes">Start Building With Us</ButtonLink>
          </div>
        </div>
      </section>

      {projects.length > 0 && (
        <section className="pt-[var(--g-6xl)]" id="showcase">
          <div className="container-site">
            <SplitHead title="Projects Built at CAD" text="Work by CAD Institute learners, from the problem they solved to the finished result." />
            <div className="hub__grid">
              {projects.map((p, i) => (
                <article key={p.slug} className="hub-card" {...reveal((i % 3) * 120)}>
                  <Link href={`/projects/${p.slug}`} className="hub-card__media" tabIndex={-1} aria-hidden="true">
                    <Image
                      src={p.image ?? "/images/placeholder/robot-competition.jpg"}
                      alt=""
                      fill
                      sizes="(min-width: 992px) 440px, (min-width: 768px) 50vw, 100vw"
                      className="photo"
                    />
                  </Link>
                  <span className="kicker hub-card__tag">{projectCategoryLabel[p.category]}</span>
                  <Link href={`/projects/${p.slug}`} className="hub-card__title">
                    {p.title}
                  </Link>
                  {p.summary && <p className="hub-card__text">{p.summary}</p>}
                </article>
              ))}
            </div>
          </div>
        </section>
      )}

      <DarkBand kicker="From the Workshop" title="Prototyping, Wiring, Testing" text="A look at the hands-on work every project is built on. Drag to explore.">
        <PhotoGallery
          label="Photos of prototyping and electronics work"
          photos={[
            { image: "/images/placeholder/teens-robotics-table.jpg", text: "Robot builds" },
            { image: "/images/placeholder/smart-speaker.jpg", text: "Home automation" },
            { image: "/images/placeholder/sensors.jpg", text: "Sensor modules" },
            { image: "/images/placeholder/screwdriver-circuit.jpg", text: "Circuit assembly" },
            { image: "/images/placeholder/3d-printer.jpg", text: "3D printing" },
            { image: "/images/placeholder/raspberry-pi.jpg", text: "Single-board computers" },
            { image: "/images/placeholder/arduino-uno-closeup.jpg", text: "Microcontrollers" },
            { image: "/images/placeholder/fiber-connectors.jpg", text: "Fibre connections" },
          ]}
        />
      </DarkBand>

      {/* Brief §13: videos, photographs and innovation challenges */}
      <section className="py-[var(--g-6xl)]">
        <div className="container-site">
          <SplitHead
            title="Videos, Photos & Challenges"
            text="Every build is documented, so learners can show what they made and how it works."
            action={{ href: "/contact", label: "Propose a Challenge" }}
          />
          <FeatureCards
            cards={[
              { title: "Demonstration Videos", text: "Short videos of finished builds in action, published as each cohort completes its projects.", Icon: Clapperboard },
              { title: "Project Photographs", text: "Photos from problem to final build, showing how each project came together.", Icon: Camera, image: "/images/placeholder/pi-controller-build.jpg" },
              { title: "Innovation Challenges", text: "Themed challenges where learners solve real problems with software, AI, security and hardware.", Icon: Trophy },
            ]}
          />
        </div>
      </section>

      <section className="pb-[var(--g-6xl)]">
        <div className="container-site">
          <ImageRows
            label="How Projects Work"
            title="Every project follows the same path, so each learner can explain how and why their build works."
            rows={[
              { title: "Problem", sub: "Start with a real need: a task to automate, a fault to detect, a space to make smarter.", tag: "Define", image: "/images/placeholder/team-testing-build.jpg" },
              { title: "Design", sub: "Sketch the system, choose components and plan how they connect.", tag: "Plan", image: "/images/placeholder/cad-design-workstation.jpg" },
              { title: "Build", sub: "Write the code, wire the hardware or configure the system, then put it together.", tag: "Make", image: "/images/placeholder/hands-wiring-laptop.jpg" },
              { title: "Test", sub: "Measure, troubleshoot and improve until it works reliably.", tag: "Prove", image: "/images/placeholder/fiber-field-test.jpg" },
              { title: "Final Project", sub: "Present the working build with photos, video and documentation.", tag: "Show", image: "/images/placeholder/robot-build.jpg" },
            ]}
          />
          <p className="mt-10 flex items-center gap-2 text-slate" {...reveal()}>
            Want to showcase a project or set an innovation challenge?
            <Link href="/contact" className="link-line text-ink">
              <span className="link-line__row">
                Get in touch
                <ArrowIcon />
              </span>
              <span className="link-line__line" />
            </Link>
          </p>
        </div>
      </section>

      <CtaRibbons />
    </>
  );
}
