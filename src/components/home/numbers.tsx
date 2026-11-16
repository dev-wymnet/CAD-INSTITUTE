import type { CSSProperties } from "react";
import { ButtonLink } from "@/components/ui/button";
import { Odometer } from "@/components/ui/odometer";
import { inView, reveal } from "@/lib/reveal";
import { cn } from "@/lib/utils";

type Stat = { value: number; unit: string; text: string; tone: "accent" | "light" | "dark" };

// Landing spots (centre x as % of the row, centre y px), rotation and drop
// order measured from the reference's falling pills.
const pills: { label: string; x: string; y: number; r: number; o: number; tone: string }[] = [
  { label: "Practical Training", x: "10.4%", y: 177, r: 12, o: 0, tone: "bg-white text-ink" },
  { label: "Hands-on Projects", x: "27%", y: 178, r: -28, o: 1, tone: "bg-accent text-ink" },
  { label: "Industry-Focused", x: "41%", y: 112, r: 9, o: 3, tone: "bg-signal text-white" },
  { label: "Career-Ready", x: "43.2%", y: 200, r: 5, o: 2, tone: "bg-white text-ink" },
  { label: "Future-Proof", x: "61%", y: 174, r: -26, o: 4, tone: "bg-white/10 text-white" },
  { label: "Innovation-Driven", x: "76.8%", y: 228, r: 8, o: 5, tone: "bg-accent text-ink" },
  { label: "Computer Science • AI • Cybersecurity", x: "86%", y: 157, r: -6, o: 6, tone: "bg-violet text-white" },
];

export function Numbers({ stats }: { stats: { bootcamps: number; areas: number; services: number } }) {
  const items: Stat[] = [
    { value: stats.bootcamps, unit: "Courses", text: "Bootcamps and short courses across AI, robotics, IoT, networking and digital business.", tone: "accent" },
    { value: stats.areas, unit: "Programmes", text: "The ND in Computer Science, professional certificates in Cybersecurity and AI, and practical skills programmes.", tone: "light" },
    { value: stats.services, unit: "Services", text: "Walk-in digital services at the CAD Digital Hub, from printing to online applications.", tone: "dark" },
  ];

  return (
    <section className="stats">
      <div className="stats__glow" aria-hidden="true" />
      <div className="container-site stats__inner">
        <div className="head-split">
          <div className="head-split__title" {...reveal()}>
            <h2 className="stats__title">CAD Institute in Numbers</h2>
          </div>
          <div className="head-split__aside stats__aside" {...reveal(100)}>
            <p>One facility. Three connected ways to learn, build and grow.</p>
            <ButtonLink href="/programmes">Get Started</ButtonLink>
          </div>
        </div>

        <div className="stats__row" {...reveal(150)}>
          {items.map((s, i) => (
            <div key={s.unit} className={cn("stat", i === 0 && "stat--wide")}>
              <div className={cn("stat__card", `stat__card--${s.tone}`)}>
                <div className="stat__top">
                  <Odometer value={s.value} className="stat__num" />
                  <span className="stat__unit">{s.unit}</span>
                </div>
                <p className="stat__text">{s.text}</p>
              </div>
            </div>
          ))}
        </div>

        <div className="stats__pills" {...inView} aria-hidden="true">
          <div className="stats__pills-inner">
            {pills.map((p) => (
              <span
                key={p.label}
                className="drop"
                style={{ "--x": p.x, "--y": `${p.y}px`, "--o": p.o } as CSSProperties}
              >
                <span className={cn("drop__pill", p.tone)} style={{ "--r": `${p.r}deg` } as CSSProperties}>
                  {p.label}
                </span>
              </span>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
