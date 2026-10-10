"use client";

import { useEffect, useRef, useState } from "react";
import Link from "@/components/dashboard/link";
import { usePathname } from "next/navigation";
import {
  Award,
  Banknote,
  BarChart3,
  BookOpen,
  Boxes,
  CalendarDays,
  CircleHelp,
  ClipboardList,
  Contact,
  Cpu,
  ExternalLink,
  GraduationCap,
  History,
  Image as ImageIcon,
  Inbox,
  LayoutDashboard,
  Layers,
  ListTodo,
  Mail,
  Menu,
  MessageSquareQuote,
  MessageSquareText,
  Newspaper,
  Search,
  Settings,
  ShieldCheck,
  ShoppingBag,
  ShoppingCart,
  Store,
  UserCog,
  UserRound,
  Users,
  Wrench,
  X,
  type LucideIcon,
} from "lucide-react";
import { signOut } from "@/lib/dashboard/actions/auth";

const icons: Record<string, LucideIcon> = {
  overview: LayoutDashboard,
  search: Search,
  tasks: ListTodo,
  enquiries: Inbox,
  learners: Contact,
  enrolments: ClipboardList,
  certificates: Award,
  templates: MessageSquareText,
  payments: Banknote,
  sales: ShoppingCart,
  reports: BarChart3,
  programmes: GraduationCap,
  bootcamps: Cpu,
  cohorts: CalendarDays,
  tracks: Layers,
  instructors: UserRound,
  hub: Store,
  products: ShoppingBag,
  categories: Boxes,
  news: Newspaper,
  projects: Wrench,
  testimonials: MessageSquareQuote,
  faqs: CircleHelp,
  media: ImageIcon,
  newsletter: Mail,
  settings: Settings,
  team: Users,
  roles: ShieldCheck,
  activity: History,
  guide: BookOpen,
  account: UserCog,
};

export type NavItem = { href: string; label: string; icon: string; count?: number; tone?: "accent" | "warn" };
export type NavGroup = { title: string | null; items: NavItem[] };

export function Sidebar({ groups, name, role }: { groups: NavGroup[]; name: string; role: string }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const searchRef = useRef<HTMLInputElement>(null);
  const menuButton = useRef<HTMLButtonElement>(null);
  const isCurrent = (href: string) => (href === "/dashboard" ? pathname === href : pathname === href || pathname.startsWith(`${href}/`));

  // Ctrl+K or "/" jumps to search; Escape closes the phone menu.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const typing = /^(INPUT|TEXTAREA|SELECT)$/.test((e.target as HTMLElement | null)?.tagName ?? "") || (e.target as HTMLElement | null)?.isContentEditable;
      if (((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") || (e.key === "/" && !typing)) {
        e.preventDefault();
        setOpen(true);
        setTimeout(() => searchRef.current?.focus(), 0);
      } else if (e.key === "Escape" && open) {
        setOpen(false);
        menuButton.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  // The page behind the phone menu doesn't scroll.
  useEffect(() => {
    document.documentElement.classList.toggle("dash-menu-open", open);
    return () => document.documentElement.classList.remove("dash-menu-open");
  }, [open]);

  return (
    <>
      <div className="dash__topbar">
        <Link href="/dashboard" className="dash__brand dash__brand--top">
          <span className="dash__mark" aria-hidden="true" /> CAD Dashboard
        </Link>
        <button ref={menuButton} type="button" className="dash__menu-btn" aria-label="Open menu" aria-expanded={open} aria-controls="dash-side" onClick={() => setOpen(true)}>
          <Menu aria-hidden="true" />
        </button>
      </div>
      {open && <div className="dash__scrim" aria-hidden="true" onClick={() => setOpen(false)} />}
      <aside id="dash-side" className={`dash__side${open ? " is-open" : ""}`} aria-label="Dashboard">
        <div className="dash__brand">
          <span className="dash__mark" aria-hidden="true" />
          CAD Institute
          <small>Staff</small>
          <button type="button" className="dash__close" aria-label="Close menu" onClick={() => setOpen(false)}>
            <X aria-hidden="true" />
          </button>
        </div>
        <form action="/dashboard/search" className="dash__search" role="search">
          <Search aria-hidden="true" />
          <input ref={searchRef} name="q" type="search" placeholder="Search everything" aria-label="Search the dashboard" />
          <kbd aria-hidden="true">Ctrl K</kbd>
        </form>
        <nav onClick={(e) => (e.target as Element).closest("a") && setOpen(false)}>
          {groups.map((group, gi) => (
            <div key={group.title ?? gi} className="dash__navgroup">
              {group.title && <p className="dash__group">{group.title}</p>}
              {group.items.map((item) => {
                const Icon = icons[item.icon] ?? LayoutDashboard;
                return (
                  <Link key={item.href} href={item.href} className="dash__link" aria-current={isCurrent(item.href) ? "page" : undefined}>
                    <Icon aria-hidden="true" />
                    {item.label}
                    {item.count ? (
                      <span className={`dash__count${item.tone === "warn" ? " dash__count--warn" : ""}`} aria-label={`${item.count} waiting`}>
                        {item.count}
                      </span>
                    ) : null}
                  </Link>
                );
              })}
            </div>
          ))}
        </nav>
        <div className="dash__me">
          <strong>{name}</strong>
          {role}
          <div className="dash__me-actions">
            <a href="/" target="_blank" rel="noopener">
              View website <ExternalLink aria-hidden="true" />
            </a>
            <Link href="/dashboard/account">My account</Link>
            <form action={signOut}>
              <button type="submit">Sign out</button>
            </form>
          </div>
        </div>
      </aside>
    </>
  );
}
