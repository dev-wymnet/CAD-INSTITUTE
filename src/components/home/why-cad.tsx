import { Cpu, HardHat, Rocket, Wrench, type LucideIcon } from "lucide-react";
import { ButtonLink } from "@/components/ui/button";
import { reveal } from "@/lib/reveal";

// Brief §9 "Why CAD Institute": all six points, paired into the reference's four cards.
const reasons: { title: string; text: string; Icon: LucideIcon }[] = [
  { title: "Practical Training", text: "Real equipment and hands-on projects you build yourself.", Icon: Wrench },
  { title: "Emerging Technologies", text: "AI, IoT, robotics and smart tech, taught as used today.", Icon: Cpu },
  { title: "Industry Skills", text: "Industry-focused, job-ready skills in a modern learning environment.", Icon: HardHat },
  { title: "Career & Entrepreneurship", text: "CV, portfolio and business support for your next step.", Icon: Rocket },
];

export function WhyCad() {
  return (
    <section className="why">
      <div className="container-site">
        <div className="head-split">
          <div className="head-split__title" {...reveal()}>
            <h2 className="why__title">Why Learn at CAD Institute</h2>
          </div>
          <div className="head-split__aside why__aside" {...reveal(100)}>
            <p>Practical skills, real projects and a clear route from learning to earning.</p>
            <ButtonLink href="/apply">Apply Now</ButtonLink>
          </div>
        </div>

        <div className="why__grid">
          {reasons.map(({ title, text, Icon }, i) => (
            <div key={title} className="why__cell" {...reveal(i * 90)}>
              <div className="why-card">
                <div className="why-card__inner">
                  <div className="why-card__icon" aria-hidden="true">
                    <span>
                      <Icon strokeWidth={1.5} />
                      <Icon strokeWidth={1.5} />
                    </span>
                  </div>
                  <h3 className="why-card__title">{title}</h3>
                  <p className="why-card__text">{text}</p>
                </div>
                <span className="why-card__bg" aria-hidden="true" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
