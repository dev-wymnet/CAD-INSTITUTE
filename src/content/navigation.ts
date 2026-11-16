import type { NavItem } from "@/lib/types";
import { programmes as seedProgrammes, futureAreas } from "./programmes";
import { bootcampCategories as seedCategories } from "./bootcamps";

type Linkable = { slug: string; shortTitle: string; qualificationType?: string };

const programmeLink = (p: Linkable) => ({ label: p.shortTitle, href: `/programmes/${p.slug}` });

// Brief §2 lists eleven top-level items; they're grouped here so the header
// stays usable, with every page still one click away. Programme and track
// links come from the dashboard data (see SiteNavbar). Go-live brief §1: the
// ND and the professional certificates sit in their own column, apart from
// the skills programmes.
export const buildMainNav = (programmes: Linkable[], bootcampCategories: Linkable[]): NavItem[] => {
  const qualifications = programmes.filter((p) => p.qualificationType === "nd" || p.qualificationType === "professional_certificate");
  const skills = programmes.filter((p) => !qualifications.includes(p));
  return [
    {
      label: "Programmes",
      href: "/programmes",
      groups: [
        ...(qualifications.length
          ? [{ title: "Qualifications", links: [...qualifications.map(programmeLink), { label: "Learning pathway", href: "/programmes#pathway" }] }]
          : []),
        {
          title: "Skills programmes",
          links: [
            ...skills.map(programmeLink),
            ...futureAreas.slice(0, qualifications.length ? 1 : 4).map((a) => ({ label: a, href: "/programmes#future", note: "Soon" })),
          ],
        },
      ],
    },
    ...restOfNav(bootcampCategories),
  ];
};

const restOfNav = (bootcampCategories: Linkable[]): NavItem[] => [
  {
    label: "Bootcamps",
    href: "/bootcamps",
    groups: [
      {
        title: "Bootcamp tracks",
        links: bootcampCategories.map((c) => ({ label: c.shortTitle, href: `/bootcamps#${c.slug}` })),
      },
      {
        title: "Get started",
        links: [
          { label: "All bootcamps", href: "/bootcamps" },
          { label: "Register for a bootcamp", href: "/register" },
          { label: "Train your team", href: "/corporate-training" },
        ],
      },
    ],
  },
  { label: "Corporate Training", href: "/corporate-training" },
  // Brief §8: "CAD Digital Hub & Tech Boutique" is the navigation name.
  { label: "Digital Hub & Tech Boutique", href: "/digital-hub" },
  {
    label: "About",
    href: "/about",
    groups: [
      {
        title: "Institute",
        links: [
          { label: "About CAD", href: "/about" },
          { label: "Student Projects", href: "/projects" },
          { label: "Admissions", href: "/admissions" },
          { label: "Career Paths & Support", href: "/career-support" },
          { label: "Student Resources", href: "/student-resources" },
          { label: "Verify a Certificate", href: "/verify" },
        ],
      },
      {
        title: "Connect",
        links: [
          { label: "Request Programme Details", href: "/contact#message" },
          { label: "Visit CAD Institute", href: "/contact#visit" },
          { label: "News & Events", href: "/news" },
          { label: "Apply Now", href: "/apply" },
        ],
      },
    ],
  },
];

export const mainNav = buildMainNav(seedProgrammes, seedCategories);

export const footerNav = [
  {
    title: "Learn",
    links: [
      { label: "ND Computer Science", href: "/programmes/nd-computer-science" },
      { label: "Certificates", href: "/programmes#pathway" },
      { label: "Programmes", href: "/programmes" },
      { label: "Bootcamps", href: "/bootcamps" },
      { label: "Corporate Training", href: "/corporate-training" },
      { label: "Admissions", href: "/admissions" },
      { label: "Apply Now", href: "/apply" },
    ],
  },
  {
    title: "Digital Hub & Tech Boutique",
    links: [
      { label: "Digital Services", href: "/digital-hub#services" },
      { label: "Tech Boutique", href: "/digital-hub#boutique" },
      { label: "Learning Kits", href: "/digital-hub#kits" },
    ],
  },
  {
    title: "Institute",
    links: [
      { label: "About CAD", href: "/about" },
      { label: "Student Projects", href: "/projects" },
      { label: "Career Support", href: "/career-support" },
      { label: "Student Resources", href: "/student-resources" },
      { label: "News & Events", href: "/news" },
      { label: "Visit CAD Institute", href: "/contact#visit" },
      { label: "Contact", href: "/contact" },
    ],
  },
];
