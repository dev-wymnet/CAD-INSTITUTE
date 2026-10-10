import type { Bootcamp, BootcampCategory } from "@/lib/types";

// CAD Tech Bootcamps & Short Courses (brief §5). These are CAD Institute short
// courses and must never be presented as NSQ qualifications. Fees, durations,
// formats and cohorts are left empty until management sets them.
export const bootcampCategories: BootcampCategory[] = [
  {
    slug: "ai-automation",
    title: "Artificial Intelligence & Automation",
    shortTitle: "AI & Automation",
    summary: "Practical AI for work and business: generative AI, prompting, automation and AI agents.",
  },
  {
    slug: "robotics-electronics",
    title: "Robotics & Electronics",
    shortTitle: "Robotics",
    summary: "Build, wire and program robots and electronic systems with microcontrollers and sensors.",
  },
  {
    slug: "iot-smart-technology",
    title: "IoT & Smart Technology",
    shortTitle: "IoT & Smart Tech",
    summary: "Connected devices, smart homes, smart security and complete IoT projects.",
  },
  {
    slug: "telecom-network",
    title: "Telecommunications & Network Technology",
    shortTitle: "Telecom & Networks",
    summary: "Cabling, networking, routers, telecom installation and fibre optics fundamentals.",
  },
  {
    slug: "digital-business",
    title: "Digital & Business Technology",
    shortTitle: "Digital & Business",
    summary: "Excel, Power BI, digital marketing, content, websites, e-commerce and digital enterprise.",
  },
];

const b = (
  category: Bootcamp["category"],
  title: string,
  summary: string,
  featured = false,
): Bootcamp => ({
  slug: title
    .toLowerCase()
    .replace(/&/g, "and")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, ""),
  title,
  category,
  summary,
  featured,
  feeNaira: null,
  duration: null,
  format: null,
  nextCohort: null,
});

export const bootcamps: Bootcamp[] = [
  b("ai-automation", "Practical Generative AI", "Use generative AI tools to write, research, design and analyse with confidence.", true),
  b("ai-automation", "AI for Business & Productivity", "Apply AI to everyday business tasks: documents, reports, customer service and planning."),
  b("ai-automation", "Prompt Engineering", "Write clear, structured prompts that get reliable results from AI models."),
  b("ai-automation", "AI Workflow Automation", "Connect apps and AI to automate repetitive tasks and business workflows.", true),
  b("ai-automation", "AI Agents / Agentic AI", "Understand and build AI agents that plan, use tools and complete multi-step tasks.", true),
  b("ai-automation", "AI for Entrepreneurs", "Use AI to research markets, create content and run a leaner business."),

  b("robotics-electronics", "Introduction to Robotics", "How robots sense, decide and move, with hands-on builds from day one.", true),
  b("robotics-electronics", "Arduino Programming", "Program Arduino boards to read sensors, drive outputs and control devices.", true),
  b("robotics-electronics", "Robotics for Beginners", "A first, friendly route into building and programming simple robots."),
  b("robotics-electronics", "Sensors & Microcontrollers", "Wire, read and calibrate common sensors with microcontroller boards."),
  b("robotics-electronics", "Embedded Systems Fundamentals", "The hardware and software basics behind devices that run on embedded code."),
  b("robotics-electronics", "Build Your First Robot", "Assemble, wire, program and test a working robot of your own.", true),

  b("iot-smart-technology", "Introduction to IoT", "How connected devices collect data, communicate and get controlled remotely.", true),
  b("iot-smart-technology", "Smart Home Technology", "Smart lighting, switches, sensors and hubs: how they work and how to set them up.", true),
  b("iot-smart-technology", "Smart Security Systems", "Install and configure smart cameras, alarms, access control and monitoring."),
  b("iot-smart-technology", "Home Automation Fundamentals", "Plan, connect and automate devices around the home and office."),
  b("iot-smart-technology", "IoT Project Bootcamp", "Design and build a complete IoT project, from sensor to dashboard.", true),

  b("telecom-network", "Introduction to Telecommunications", "How voice and data networks work, from equipment to the end user."),
  b("telecom-network", "Structured Network Cabling", "Plan, terminate, label and test copper network cabling to standard.", true),
  b("telecom-network", "Basic Networking", "IP addressing, switching, Wi-Fi and the essentials of small networks."),
  b("telecom-network", "Router & Network Configuration", "Configure routers, switches and wireless access points step by step.", true),
  b("telecom-network", "Telecom Installation Fundamentals", "Safe installation practice for telecom equipment and related infrastructure."),
  b("telecom-network", "Fibre Optics Fundamentals", "Fibre types, connectors, splicing concepts and testing basics.", true),

  b("digital-business", "Microsoft Excel for Business", "Formulas, tables, charts and reports for everyday business data.", true),
  b("digital-business", "Power BI Fundamentals", "Turn spreadsheets into interactive dashboards and reports.", true),
  b("digital-business", "Digital Marketing", "Plan campaigns across search, social, email and content."),
  b("digital-business", "Social Media for Business", "Grow and manage a business presence across social platforms."),
  b("digital-business", "Canva & Digital Content Creation", "Design graphics, flyers, presentations and short-form content."),
  b("digital-business", "Website Development Fundamentals", "HTML, CSS and the basics of building and publishing a website.", true),
  b("digital-business", "WordPress Website Development", "Build and manage a professional website with WordPress."),
  b("digital-business", "E-commerce Setup", "Set up an online store, payments and product listings."),
  b("digital-business", "Computer Productivity Skills", "Confident everyday computing: files, email, documents and online tools."),
  b("digital-business", "Digital Entrepreneurship", "Start and grow a business using digital tools and online channels."),
];
