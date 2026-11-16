import { AppWindow, BrainCircuit, FlaskConical, ShieldCheck } from "lucide-react";
import { ImageTiles, SplitHead } from "@/components/sections/blocks";

/**
 * Brief §9 "Practical Learning", updated for the go-live brief §5: the
 * practical activities in the curriculum (application development, AI
 * projects, cybersecurity exercises) alongside the labs.
 */
export function PracticalLearning() {
  return (
    <section className="practical">
      <div className="container-site">
        <SplitHead
          title="Practical Learning"
          text="Theory is put to work in the lab: you build applications, work on AI projects, practise securing systems and finish projects you can show."
          action={{ href: "/projects", label: "See Student Projects" }}
        />
        <ImageTiles
          image="/images/placeholder/workshop-laptops.jpg"
          alt="Learners working together on laptops in a workshop"
          tiles={[
            { title: "Application Development", text: "Write code and build working web and mobile applications.", Icon: AppWindow, tone: "accent" },
            { title: "AI Projects", text: "Prepare data, use AI tools and build small AI applications.", Icon: BrainCircuit },
            { title: "Cybersecurity Exercises", text: "Secure systems and respond to simulated incidents in a safe lab.", Icon: ShieldCheck, tone: "blue" },
            { title: "Labs & Equipment", text: "Computers, networks, controllers and test gear for hands-on practice.", Icon: FlaskConical },
          ]}
        />
      </div>
    </section>
  );
}
