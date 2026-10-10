import {
  Bot,
  Cable,
  ChartColumn,
  CircuitBoard,
  Cpu,
  House,
  Network,
  Radar,
  Router,
  ShieldCheck,
  Sparkles,
  Workflow,
  type LucideIcon,
} from "lucide-react";
import { Marquee } from "@/components/ui/marquee";
import { reveal } from "@/lib/reveal";

// Icon + name pairs stand in for the reference's logo strip (no third-party logos).
const items: { label: string; Icon: LucideIcon }[] = [
  { label: "Microcontrollers", Icon: Cpu },
  { label: "Sensors & Actuators", Icon: Radar },
  { label: "Fibre Optics", Icon: Cable },
  { label: "Structured Cabling", Icon: Network },
  { label: "Routers & Switches", Icon: Router },
  { label: "Home Automation", Icon: House },
  { label: "Embedded Systems", Icon: CircuitBoard },
  { label: "Smart Security", Icon: ShieldCheck },
  { label: "Generative AI", Icon: Sparkles },
  { label: "Workflow Automation", Icon: Workflow },
  { label: "Power BI", Icon: ChartColumn },
  { label: "Robotics", Icon: Bot },
];

export function TechMarquee({ light = false, title = "Technologies You’ll Work With" }: { light?: boolean; title?: string }) {
  return (
    <section className={light ? "tech tech--light" : "tech"} aria-label={title}>
      <div className="container-site">
        <p className="dot-title" {...reveal()}>
          {title}
        </p>
        <div className="tech__marquee" {...reveal(100)}>
          <Marquee duration={20}>
            {items.map(({ label, Icon }) => (
              <span key={label} className="tech__item">
                <Icon aria-hidden="true" strokeWidth={1.8} />
                {label}
              </span>
            ))}
          </Marquee>
        </div>
      </div>
    </section>
  );
}
