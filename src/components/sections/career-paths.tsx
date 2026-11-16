import Link from "next/link";
import { ImageRows } from "@/components/sections/blocks";
import { ArrowIcon } from "@/components/ui/icons";
import { reveal } from "@/lib/reveal";

// Go-live brief §6: how the programmes relate to each field. Worded as skills
// and starting points, never as a promise of a job.
const paths = [
  {
    title: "Software Development",
    sub: "Programming, databases and application development in the ND build the foundation for software and web development work.",
    tag: "ND Computer Science",
    image: "/images/placeholder/woman-laptop-desk.jpg",
  },
  {
    title: "IT Support",
    sub: "Computer hardware, operating systems and networking prepare learners for IT support and helpdesk roles.",
    tag: "ND Computer Science",
    image: "/images/placeholder/headphones-workstation.jpg",
  },
  {
    title: "Artificial Intelligence",
    sub: "Working with data, machine learning and practical AI projects introduce the skills behind AI and data work.",
    tag: "AI Certificate",
    image: "/images/placeholder/dashboard-laptop.jpg",
  },
  {
    title: "Cybersecurity",
    sub: "Network defence, system hardening and hands-on security exercises give a practical starting point in cybersecurity.",
    tag: "Cybersecurity Certificate",
    image: "/images/placeholder/cctv-wall.jpg",
  },
];

/** "Explore Career Paths" (homepage and Career Support page). */
export function CareerPaths({ className = "py-[var(--g-6xl)]" }: { className?: string }) {
  return (
    <section className={className} id="career-paths">
      <div className="container-site">
        <ImageRows
          label="Explore Career Paths"
          title="Where your studies can lead: the skills behind four growing areas of technology work."
          rows={paths}
        />
        <div className="careers__foot" {...reveal()}>
          <p className="careers__note">
            Our programmes build skills, projects and evidence employers look for. They do not guarantee employment.
          </p>
          <Link href="/career-support" className="link-line">
            <span className="link-line__row">
              Career Support
              <ArrowIcon />
            </span>
            <span className="link-line__line" />
          </Link>
        </div>
      </div>
    </section>
  );
}
