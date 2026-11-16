import type { BootcampCategorySlug, TechAreaSlug } from "@/lib/types";

// Supporting copy for inner pages. Kept factual: nothing here states fees,
// dates, accreditation or outcomes that management hasn't confirmed.

type ProgrammeDetail = { overview: string; approach: string; secondImage: string; bootcampTrack: BootcampCategorySlug | null };

export const programmeDetail: Record<TechAreaSlug | "nd-computer-science" | "professional-certificate-cybersecurity" | "professional-certificate-artificial-intelligence", ProgrammeDetail> = {
  "nd-computer-science": {
    overview:
      "The National Diploma (ND) in Computer Science gives learners a recognised academic foundation in computing. Learners study how computer systems, software and networks work, then put that knowledge into practice in the lab by writing programs, building applications and working with databases and networks.",
    approach:
      "Lectures are paired with practical lab sessions. Learners write and test code, build working applications and complete a supervised project, so they finish with both the qualification and evidence of what they can do.",
    secondImage: "/images/placeholder/student-laptop.jpg",
    bootcampTrack: null,
  },
  "professional-certificate-cybersecurity": {
    overview:
      "This professional certificate builds practical cybersecurity skills alongside or after the ND. Learners study common threats and how organisations defend against them, then practise securing systems and networks in guided exercises.",
    approach:
      "Every topic ends in a practical exercise: configuring systems securely, spotting weaknesses and responding to simulated incidents, always within safe, ethical lab conditions.",
    secondImage: "/images/placeholder/rack-cabling.jpg",
    bootcampTrack: null,
  },
  "professional-certificate-artificial-intelligence": {
    overview:
      "This professional certificate introduces the ideas behind artificial intelligence and how it is used today. Learners work with data, explore machine learning and use modern AI tools to build small, practical AI projects.",
    approach:
      "Learning is project-led: learners prepare data, try out models and AI tools, and finish with a working AI project they can demonstrate and explain.",
    secondImage: "/images/placeholder/code-laptop.jpg",
    bootcampTrack: null,
  },
  "smart-infrastructure-iot": {
    overview:
      "This programme develops the practical skills to plan, install, connect and maintain smart devices and home-automation systems. Learners work with sensors, actuators and controllers in the lab, then configure and troubleshoot complete systems for homes and buildings, with safe working practice throughout.",
    approach:
      "Every topic is taught on real equipment. Learners wire and test devices, connect them into working systems and document what they build, so the skills carry straight into installation and support work.",
    secondImage: "/images/placeholder/security-camera-indoor.jpg",
    bootcampTrack: "iot-smart-technology",
  },
  "telecommunications-networks": {
    overview:
      "Learners build the hands-on skills to install, configure, test and maintain telecommunications equipment and the network infrastructure that connects it. The programme combines equipment knowledge with field practice in testing, fault-finding, documentation and workplace safety.",
    approach:
      "Practical sessions mirror field work: installing and configuring equipment, taking measurements, tracing faults and recording results the way a technician would on site.",
    secondImage: "/images/placeholder/fibre-patch-panel.jpg",
    bootcampTrack: "telecom-network",
  },
  "robotics-embedded-systems": {
    overview:
      "A practical route into robotics and embedded systems. Learners program microcontrollers, work with sensors and actuators, assemble robotic systems and integrate them into automated solutions, finishing with tested, working projects.",
    approach:
      "Learning is project-led: each stage adds a new capability to a robot or embedded device, and every learner tests and troubleshoots their own build before presenting the final project.",
    secondImage: "/images/placeholder/breadboard-jumpers.jpg",
    bootcampTrack: "robotics-electronics",
  },
};

// Photos for each bootcamp track, used for the bootcamp rows on bootcamp and
// programme pages. Kept apart from the programme banners and kits so a page
// never shows the same photo twice.
export const trackImages: Record<BootcampCategorySlug, string[]> = {
  "ai-automation": ["/images/placeholder/ai-chip.jpg", "/images/placeholder/woman-laptop-window.jpg", "/images/placeholder/student-laptop.jpg", "/images/placeholder/code-laptop.jpg", "/images/placeholder/headphones-workstation.jpg"],
  "robotics-electronics": ["/images/placeholder/robot-car-arduino.jpg", "/images/placeholder/arduino-wired.jpg", "/images/placeholder/robot-car-sensor.jpg", "/images/placeholder/screwdriver-circuit.jpg", "/images/placeholder/teens-robotics-table.jpg"],
  "iot-smart-technology": ["/images/placeholder/smart-thermostat-app.jpg", "/images/placeholder/smart-speaker.jpg", "/images/placeholder/cctv-wall.jpg", "/images/placeholder/cctv-dome.jpg", "/images/placeholder/automation-build.jpg"],
  "telecom-network": ["/images/placeholder/patch-panel-hand.jpg", "/images/placeholder/small-switch.jpg", "/images/placeholder/fibre-yellow-rack.jpg", "/images/placeholder/telecom-tower-red.jpg", "/images/placeholder/wifi-router-home.jpg"],
  "digital-business": ["/images/placeholder/social-media-phone.jpg", "/images/placeholder/dashboard-laptop.jpg", "/images/placeholder/design-tablet.jpg", "/images/placeholder/code-monitors.jpg", "/images/placeholder/woman-laptop-smiling.jpg"],
};

// What each bootcamp track works on (track-level, not course promises).
export const trackFocus: Record<BootcampCategorySlug, string[]> = {
  "ai-automation": [
    "Hands-on use of current AI tools",
    "Writing clear, reliable prompts",
    "Automating everyday work tasks",
    "Safe and responsible use of AI",
    "A practical mini project",
  ],
  "robotics-electronics": [
    "Circuits, sensors and microcontrollers",
    "Programming boards to control devices",
    "Assembling and wiring robotic systems",
    "Testing and troubleshooting builds",
    "A working project to take away",
  ],
  "iot-smart-technology": [
    "How connected devices communicate",
    "Setting up smart home and security devices",
    "Automating devices and routines",
    "Basic configuration and troubleshooting",
    "A complete IoT project",
  ],
  "telecom-network": [
    "Network and telecom fundamentals",
    "Cabling, termination and testing",
    "Router, switch and Wi-Fi configuration",
    "Safe installation practice",
    "Practical fault-finding",
  ],
  "digital-business": [
    "Everyday business software skills",
    "Data, reports and dashboards",
    "Content, marketing and social media",
    "Websites and online stores",
    "Applying it to your work or business",
  ],
};

export const trackAudience: Record<BootcampCategorySlug, string> = {
  "ai-automation": "Professionals, business owners, students and anyone who wants to work faster and smarter with AI.",
  "robotics-electronics": "Beginners, students, hobbyists and technicians who want to build and program real hardware.",
  "iot-smart-technology": "Installers, technicians, homeowners and learners interested in smart, connected technology.",
  "telecom-network": "Aspiring technicians, IT support staff and anyone starting out in networking and telecoms.",
  "digital-business": "Entrepreneurs, office staff, job seekers and small businesses building digital skills.",
};

// Lookups that also work for tracks management adds later in the dashboard.
const allTrackImages = Object.values(trackImages).flat();
export const imagesForTrack = (slug?: string | null) =>
  trackImages[slug as BootcampCategorySlug] ?? allTrackImages.filter((_, i) => i % 5 === 0);
export const focusForTrack = (slug?: string | null) => trackFocus[slug as BootcampCategorySlug] ?? [];
export const audienceForTrack = (slug?: string | null) =>
  trackAudience[slug as BootcampCategorySlug] ?? "Anyone who wants practical, hands-on technology skills.";

export type Faq = { q: string; a: string };

export const programmeFaqs: Faq[] = [
  {
    q: "What is the difference between the ND and the professional certificates?",
    a: "The National Diploma (ND) in Computer Science is a diploma programme offered through our partner institution. The professional certificates in Cybersecurity and Artificial Intelligence are separate, additional certificates available through our partner institution in Canada. Our admissions team will confirm the awarding institution for each qualification.",
  },
  {
    q: "Who are the programmes for?",
    a: "School leavers, career changers and working professionals who want a recognised foundation in computer science, practical skills in artificial intelligence and cybersecurity, or hands-on training in smart infrastructure, telecommunications or robotics.",
  },
  {
    q: "What qualification will I receive?",
    a: "Qualification and certification details for each programme are published on its page once confirmed by CAD Institute management. Ask our admissions team for the latest position.",
  },
  {
    q: "How long are the programmes and when do they start?",
    a: "Durations and intake dates will be announced on each programme page. Send an enquiry and we will let you know as soon as the next intake is confirmed.",
  },
  {
    q: "Do I need experience before I start?",
    a: "Entry requirements are being finalised. Many learners start with no prior technical experience, and our team can advise on the best starting point for you.",
  },
  {
    q: "Is the training practical?",
    a: "Yes. Alongside the theory, learners build applications, work on AI projects, complete cybersecurity exercises and use real equipment in the lab, with projects that follow a Problem, Design, Build, Test and Final Project structure.",
  },
];

export const bootcampFaqs: Faq[] = [
  {
    q: "Are bootcamps NSQ qualifications?",
    a: "No. CAD Tech Bootcamps are short, practical courses run by CAD Institute and are not NSQ qualifications. Our team confirms certificate details for each bootcamp when you register.",
  },
  {
    q: "How much does a bootcamp cost?",
    a: "Fees are published on each bootcamp page as cohorts are scheduled. Register your interest and we will send the fee and dates for your course.",
  },
  {
    q: "Can I learn online?",
    a: "Bootcamps can run in person, online or hybrid. The format for each cohort is shown on the bootcamp page once it is confirmed.",
  },
  {
    q: "Do I need my own laptop or kit?",
    a: "Requirements depend on the course. Where kits or components are needed, they will be listed, and selected items are available from the CAD Tech Boutique.",
  },
  {
    q: "Can my company book a private bootcamp?",
    a: "Yes. Any bootcamp can be adapted for a team through our corporate and institutional training service.",
  },
];

export const corporateFaqs: Faq[] = [
  {
    q: "Which organisations do you train?",
    a: "Government ministries and agencies, SMEs, NGOs, schools, private companies and professional organisations.",
  },
  {
    q: "Can training take place at our premises?",
    a: "Yes. Training can be delivered at CAD Institute, at your premises or online, depending on the topic and equipment needed.",
  },
  {
    q: "Can you customise the content?",
    a: "Every corporate programme starts with your goals. We tailor topics, depth, schedule and examples to your team and sector.",
  },
  {
    q: "How do we get a proposal?",
    a: "Send the request form with your organisation's details and training needs, and our team will follow up to scope a proposal.",
  },
];

export const admissionsFaqs: Faq[] = [
  {
    q: "How do I apply for a skills programme?",
    a: "Complete the online application with your details, the programme you are interested in and your preferred schedule and intake. Our admissions team will contact you with next steps.",
  },
  {
    q: "Is there an application fee?",
    a: "Any fees will be confirmed by our admissions team before you enrol. There is no charge to send an enquiry or application through this website.",
  },
  {
    q: "What happens after I apply?",
    a: "We review your application, contact you by phone, WhatsApp or email, answer your questions and confirm the next available intake.",
  },
  {
    q: "Can I visit before I apply?",
    a: "Yes. You are welcome to visit the institute and the CAD Digital Hub. Contact us to arrange a convenient time.",
  },
];

export const hubFaqs: Faq[] = [
  {
    q: "Do I need to be a student to use the Digital Hub?",
    a: "No. The CAD Digital Hub & Tech Boutique is open to everyone for walk-in digital services and technology products.",
  },
  {
    q: "How much do services cost?",
    a: "Service prices are displayed at the Hub and can be confirmed on WhatsApp before you visit.",
  },
  {
    q: "Can I order products in advance?",
    a: "Yes. Send an enquiry on WhatsApp with the product you need and we will confirm availability and price.",
  },
  {
    q: "Do you stock kits for CAD courses?",
    a: "Selected robotics kits, microcontroller kits, sensors and networking accessories are stocked to support CAD training.",
  },
];

export type LegalSection = { title: string; body: (string | string[])[] };

// Set `reviewed` to true once a lawyer has approved the privacy notice and
// terms; until then both pages show a "draft" label.
export const legalStatus = { updated: "2026-10-09", reviewed: false };

export const privacySections: LegalSection[] = [
  {
    title: "Who We Are",
    body: [
      "CAD Institute of Technology (\"CAD Institute\", \"we\") operates this website and is responsible for the personal data collected through it. Contact details for privacy questions are listed at the end of this notice.",
    ],
  },
  {
    title: "Information We Collect",
    body: [
      "We collect the information you choose to send us through our forms, including:",
      [
        "Your name, phone or WhatsApp number and email address",
        "The programme, bootcamp, service or training you are interested in",
        "Educational background, preferred schedule, preferred intake and how you heard about us",
        "For corporate requests: your organisation, role and training needs",
        "Your message and any other details you include",
      ],
      "We may also collect basic technical information, such as pages visited and device type, to keep the website secure and understand how it is used. Where we use analytics (such as Google Analytics), it sets cookies to measure visits; you can block these cookies in your browser settings.",
    ],
  },
  {
    title: "How We Use Your Information",
    body: [
      "We use your information to respond to enquiries, process applications and registrations, arrange corporate training, send updates you have asked for and improve our services. We do not sell your personal data.",
    ],
  },
  {
    title: "Legal Basis",
    body: [
      "We process personal data in line with the Nigeria Data Protection Act 2023, relying on your consent, on steps needed before enrolment or a contract, and on our legitimate interest in running and securing our services.",
    ],
  },
  {
    title: "Sharing and Storage",
    body: [
      "Your information is stored securely with trusted service providers that host our website, database and email on our behalf. They may only use it to provide those services to us. We share information with others only when the law requires it.",
    ],
  },
  {
    title: "How Long We Keep It",
    body: [
      "We keep enquiry and application records only as long as needed for the purpose they were collected, for our legitimate records and to meet legal obligations, then delete or anonymise them.",
    ],
  },
  {
    title: "Your Rights",
    body: [
      "You can ask to access, correct or delete your personal data, object to or restrict its use, withdraw consent at any time and unsubscribe from updates. You may also complain to the Nigeria Data Protection Commission.",
    ],
  },
  {
    title: "Security",
    body: [
      "We use encrypted connections (SSL), access controls and spam protection on our forms, and limit staff access to the information needed for their role.",
    ],
  },
  {
    title: "Updates to This Notice",
    body: ["We may update this notice from time to time. The latest version will always be published on this page."],
  },
];

export const termsSections: LegalSection[] = [
  {
    title: "Using This Website",
    body: [
      "By using this website you agree to these terms. Please use it lawfully and do not attempt to disrupt it, access restricted areas or misuse our forms.",
    ],
  },
  {
    title: "Course and Programme Information",
    body: [
      "We work to keep information accurate, but programme details, bootcamp fees, dates, formats and availability may change. Confirmed details are provided by our admissions team before you enrol.",
    ],
  },
  {
    title: "Qualifications and Certificates",
    body: [
      "Programme qualification and certification details are published only once confirmed by CAD Institute management. CAD Tech Bootcamps are short courses run by CAD Institute and are not NSQ qualifications. Any certificate issued for a bootcamp is a CAD Institute certificate, not a national qualification.",
    ],
  },
  {
    title: "Digital Hub and Tech Boutique",
    body: [
      "Prices, stock and service availability at the CAD Digital Hub & Tech Boutique are confirmed at the point of sale or by our team on WhatsApp.",
    ],
  },
  {
    title: "Intellectual Property",
    body: [
      "Website content, branding and materials belong to CAD Institute or are used with permission. Third-party photographs are credited on our Photo Credits page.",
    ],
  },
  {
    title: "Links to Other Websites",
    body: ["Links to other websites are provided for convenience. We are not responsible for their content or practices."],
  },
  {
    title: "Liability",
    body: [
      "This website is provided on an \"as is\" basis. To the extent permitted by law, CAD Institute is not liable for losses arising from its use.",
    ],
  },
  {
    title: "Governing Law",
    body: ["These terms are governed by the laws of the Federal Republic of Nigeria."],
  },
];
