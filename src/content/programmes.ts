import type { Programme } from "@/lib/types";

// Go-live brief §1–§4: the National Diploma (ND) in Computer Science and the
// additional professional certificates through the partner institution in
// Canada. The ND's NBTE wording is a proposal that stays hidden until
// management authorises it; the certificates never carry NBTE wording.
// (Keep in step with supabase/migrations/20261116000000_go_live.sql, which
// adds the same rows to a live database.)
export const qualifications: Programme[] = [
  {
    slug: "nd-computer-science",
    title: "National Diploma (ND) in Computer Science",
    shortTitle: "ND Computer Science",
    summary:
      "A National Diploma in Computer Science offered through our partner institution, building a strong foundation in programming, application development, databases, networks and computer systems.",
    image: "/images/placeholder/code-monitors.jpg",
    highlights: ["Programming", "Application development", "Networks & systems"],
    proposedQualificationFocus: null,
    topics: [
      "Introduction to computing",
      "Programming fundamentals",
      "Object-oriented programming",
      "Web and application development",
      "Database design and management",
      "Computer hardware and maintenance",
      "Operating systems",
      "Networking and data communication",
      "Systems analysis and design",
      "Supervised project",
    ],
    qualificationType: "nd",
    accreditation: {
      status: "none",
      managementAuthorized: false,
      evidenceOnFile: false,
      wording: "NBTE-accredited through our partner institution",
    },
  },
  {
    slug: "professional-certificate-cybersecurity",
    title: "Professional Certificate in Cybersecurity",
    shortTitle: "Cybersecurity Certificate",
    summary:
      "An additional professional certificate in cybersecurity, available through our partner institution in Canada, with hands-on exercises in protecting systems, networks and data.",
    image: "/images/placeholder/smart-lock-app.jpg",
    highlights: ["Security fundamentals", "Network defence", "Hands-on exercises"],
    proposedQualificationFocus: null,
    topics: [
      "Cybersecurity fundamentals",
      "Threats, vulnerabilities and risk",
      "Network security",
      "System hardening",
      "Identity and access management",
      "Security monitoring",
      "Incident response",
      "Ethical and legal practice",
      "Practical security exercises",
    ],
    qualificationType: "professional_certificate",
    accreditation: { status: "none", managementAuthorized: false, evidenceOnFile: false },
  },
  {
    slug: "professional-certificate-artificial-intelligence",
    title: "Professional Certificate in Artificial Intelligence",
    shortTitle: "AI Certificate",
    summary:
      "An additional professional certificate in artificial intelligence, available through our partner institution in Canada, with practical AI projects using data and modern AI tools.",
    image: "/images/placeholder/ai-chip.jpg",
    highlights: ["AI foundations", "Data & machine learning", "AI projects"],
    proposedQualificationFocus: null,
    topics: [
      "Foundations of artificial intelligence",
      "Python for AI",
      "Working with data",
      "Machine learning basics",
      "Generative AI tools",
      "Prompt design",
      "Building simple AI applications",
      "Responsible and ethical AI",
      "Practical AI project",
    ],
    qualificationType: "professional_certificate",
    accreditation: { status: "none", managementAuthorized: false, evidenceOnFile: false },
  },
];

// Formal skills programme areas (brief §3). Accreditation defaults keep all NSQ
// wording hidden until management authorises it in the dashboard (brief §4).
export const skillsProgrammes: Programme[] = [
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

/** Everything the site lists: the ND and certificates first, then the skills programmes. */
export const programmes: Programme[] = [...qualifications, ...skillsProgrammes];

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
  "Smart Energy Technologies",
  "Further Technology Qualifications",
];
