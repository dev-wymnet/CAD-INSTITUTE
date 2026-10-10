import type { HubService, Product, ProductCategory } from "@/lib/types";

// CAD Digital Hub & Tech Boutique (brief §8)
export const hubServices: HubService[] = [
  { title: "High-speed internet & workstation use" },
  { title: "Printing & photocopying" },
  { title: "Scanning" },
  { title: "Document typing & formatting" },
  { title: "Lamination" },
  { title: "Online applications & registrations" },
  { title: "CV / résumé preparation" },
  { title: "Passport photographs" },
  { title: "Document uploads" },
  { title: "Email & digital assistance" },
  { title: "Computer-related support" },
  { title: "Business document services" },
];

export const productCategories: ProductCategory[] = [
  { slug: "computer-phone-accessories", title: "Computer & phone accessories", image: "/images/placeholder/phone-accessories.jpg" },
  { slug: "chargers-cables", title: "Chargers & cables", image: "/images/placeholder/usb-cable.jpg" },
  { slug: "storage", title: "Flash drives & memory cards", image: "/images/placeholder/flash-drive.jpg" },
  { slug: "keyboards-mice", title: "Keyboards & mouse devices", image: "/images/placeholder/keyboard-mouse.jpg" },
  { slug: "headsets-power-banks", title: "Headsets & power banks", image: "/images/placeholder/headphones.jpg" },
  { slug: "networking-accessories", title: "Networking accessories", image: "/images/placeholder/router-white.jpg", supports: "telecommunications-networks" },
  { slug: "smart-devices", title: "Selected smart devices", image: "/images/placeholder/smart-devices-flatlay.jpg", supports: "smart-infrastructure-iot" },
  { slug: "robotics-kits", title: "Robotics kits", image: "/images/placeholder/robot-kits.jpg", supports: "robotics-embedded-systems" },
  { slug: "microcontroller-kits", title: "Arduino / microcontroller kits", image: "/images/placeholder/arduino-components-blue.jpg", supports: "robotics-embedded-systems" },
  { slug: "iot-sensors", title: "IoT devices & sensors", image: "/images/placeholder/sensors.jpg", supports: "smart-infrastructure-iot" },
  { slug: "edtech-kits", title: "Educational technology kits", image: "/images/placeholder/girl-building-kit.jpg" },
];

// Individual products (name, picture, price, stock) are added by management in
// the dashboard; until then the boutique shows one card per category.
export const products: Product[] = [];

// Corporate & Institutional Training (brief §7)
export const corporateSectors = [
  "Government ministries & agencies",
  "SMEs",
  "NGOs",
  "Schools",
  "Private companies",
  "Professional organisations",
];

export const corporateTopics = [
  "AI adoption",
  "Digital transformation",
  "Workplace technology",
  "Telecommunications",
  "IoT",
  "Automation",
  "Robotics",
  "Digital productivity",
  "Customised technical training",
];

// Career & Entrepreneurship Support (brief §12)
export const careerSupport = [
  "CV / résumé support",
  "Interview preparation",
  "Portfolio development",
  "Entrepreneurship guidance",
  "Technology business workshops",
  "Project portfolio development",
  "Career guidance",
];

// Student Projects & Innovation (brief §13)
export const projectStages = ["Problem", "Design", "Build", "Test", "Final Project"];

// Technologies named in the brief, used for the marquee.
export const technologies = [
  "Microcontrollers",
  "Sensors & Actuators",
  "Fibre Optics",
  "Structured Cabling",
  "Routers & Switches",
  "Home Automation",
  "Embedded Systems",
  "Smart Security",
  "Generative AI",
  "Workflow Automation",
  "Power BI",
  "Robotic Assembly",
];
