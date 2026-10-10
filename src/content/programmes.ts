import type { Programme } from "@/lib/types";

// Formal skills programme areas (brief §3). Accreditation defaults keep all NSQ
// wording hidden until management authorises it in the dashboard (brief §4).
export const programmes: Programme[] = [
  {
    slug: "smart-infrastructure-iot",
    title: "Smart Infrastructure & IoT Technology",
    shortTitle: "Smart Infrastructure & IoT",
    summary:
      "Install, connect, configure and troubleshoot smart devices, sensors, controllers and home-automation systems for homes and buildings.",
    image: "/images/placeholder/smart-home-app.jpg",
    highlights: ["Sensors & actuators", "Controllers", "Home automation"],
    proposedQualificationFocus: "Home Automation / IoT – NSQ Level 3",
    topics: [
      "Smart and connected devices",
      "Sensors and actuators",
      "Controllers and microcontrollers",
      "IoT systems",
      "Home automation systems",
      "System connectivity",
      "Installation and testing",
      "Configuration and troubleshooting",
      "Smart-building applications",
      "Safe working practices",
    ],
    accreditation: { status: "proposed", managementAuthorized: false, evidenceOnFile: false },
  },
  {
    slug: "telecommunications-networks",
    title: "Telecommunications & Network Infrastructure",
    shortTitle: "Telecoms & Network Infrastructure",
    summary:
      "Install, configure, test and maintain telecommunications equipment and the network infrastructure that connects it, with practical field skills.",
    image: "/images/placeholder/rack-technician.jpg",
    highlights: ["Installation", "Testing & measurement", "Maintenance"],
    proposedQualificationFocus: "Telecommunications Equipment Installation & Maintenance – NSQ Level 3",
    topics: [
      "Telecommunications equipment",
      "Installation procedures",
      "Equipment configuration",
      "Connectivity and related infrastructure",
      "Testing and measurement",
      "Fault identification",
      "Troubleshooting",
      "Equipment maintenance",
      "Technical documentation",
      "Practical field skills and workplace safety",
    ],
    accreditation: { status: "proposed", managementAuthorized: false, evidenceOnFile: false },
  },
  {
    slug: "robotics-embedded-systems",
    title: "Robotics & Embedded Systems",
    shortTitle: "Robotics & Embedded Systems",
    summary:
      "Build, program and integrate robotic systems, from microcontrollers and sensors to working automated machines and practical projects.",
    image: "/images/placeholder/robot-competition.jpg",
    highlights: ["Microcontrollers", "Automation", "System integration"],
    // Title/level must match final approval documentation (brief §3.3).
    proposedQualificationFocus: null,
    topics: [
      "Robotics fundamentals",
      "Microcontrollers",
      "Sensors",
      "Actuators",
      "Embedded systems",
      "Basic programming",
      "Robotic system assembly",
      "Automation",
      "System integration",
      "Testing and troubleshooting",
      "Practical robotics projects",
    ],
    accreditation: { status: "none", managementAuthorized: false, evidenceOnFile: false },
  },
];

// Brief §17: areas for future expansion, shown as "coming soon" only. The
// brief's last item ("other approved NSQ technology qualifications") is
// worded without NSQ until management authorises it (brief §4).
export const futureAreas = [
  "Digital Design / CAD-CAM",
  "Digital Manufacturing",
  "3D Printing",
  "Drone Technology",
  "Satellite Technology",
  "Advanced Networking",
  "Artificial Intelligence",
  "Smart Energy Technologies",
  "Further Technology Qualifications",
];
