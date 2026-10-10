import { FlaskConical, Hammer, HardHat, Wrench } from "lucide-react";
import { ImageTiles, SplitHead } from "@/components/sections/blocks";

/** Brief §9 "Practical Learning": laboratories, equipment, projects and occupational skills. */
export function PracticalLearning() {
  return (
    <section className="practical">
      <div className="container-site">
        <SplitHead
          title="Practical Learning"
          text="Laboratories, real equipment, hands-on projects and occupational skills: you learn technology by working with it."
          action={{ href: "/projects", label: "See Student Projects" }}
        />
        <ImageTiles
          image="/images/placeholder/makers-group-project.jpg"
          alt="A 3D printer building a part"
          tiles={[
            { title: "Laboratories", text: "Benches set up for electronics, IoT and telecom practice.", Icon: FlaskConical, tone: "accent" },
            { title: "Equipment", text: "Controllers, sensors, test instruments and network gear.", Icon: Wrench },
            { title: "Projects", text: "Every course builds toward a working project you can show.", Icon: Hammer, tone: "blue" },
            { title: "Occupational Skills", text: "Installation, configuration, testing and safe working practice.", Icon: HardHat },
          ]}
        />
      </div>
    </section>
  );
}
