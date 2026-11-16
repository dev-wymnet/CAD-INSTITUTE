import {
  AppWindow,
  Bot,
  BrainCircuit,
  CircuitBoard,
  Code,
  Cpu,
  Database,
  House,
  Network,
  Router,
  ShieldCheck,
  Sparkles,
  type LucideIcon,
} from "lucide-react";
import { Marquee } from "@/components/ui/marquee";
import { reveal } from "@/lib/reveal";

// Icon + name pairs stand in for the reference's logo strip (no third-party logos).
const items: { label: string; Icon: LucideIcon }[] = [
  { label: "Programming", Icon: Code },
  { label: "App Development", Icon: AppWindow },
  { label: "Databases", Icon: Database },
  { label: "Machine Learning", Icon: BrainCircuit },
  { label: "Generative AI", Icon: Sparkles },
  { label: "Cybersecurity", Icon: ShieldCheck },
  { label: "Networking", Icon: Network },
  { label: "Routers & Switches", Icon: Router },
  { label: "Microcontrollers", Icon: Cpu },
  { label: "Embedded Systems", Icon: CircuitBoard },
  { label: "Home Automation", Icon: House },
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
