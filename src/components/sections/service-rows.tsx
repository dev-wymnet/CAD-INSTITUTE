import Image from "next/image";
import Link from "next/link";
import { reveal } from "@/lib/reveal";

export type ServiceRow = {
  title: string;
  sub: string;
  href: string;
  action: string;
  image: string;
  lead?: string;
  text: string;
  /** Optional big figure shown in the expanded area, e.g. "10" + "/practical topics" */
  figure?: { value: string; label: string };
};

/**
 * Full-width rows (the reference's service list): hovering fills the
 * row light grey, turns the button accent and expands an image + summary.
 */
export function ServiceRows({ rows }: { rows: ServiceRow[] }) {
  return (
    <div className="corp__list">
      {rows.map((row, i) => (
        <div key={row.title} className="corp-row" {...reveal(Math.min(i, 3) * 60, "fade")}>
          <span className="corp-row__bg" aria-hidden="true" />
          <div className="container-site corp-row__inner">
            <div className="corp-row__top">
              <div className="corp-row__right">
                <div className="corp-row__titles">
                  <span className="corp-row__sub">{row.sub}</span>
                  <h3 className="corp-row__title">
                    <Link href={row.href}>{row.title}</Link>
                  </h3>
                </div>
                <Link href={row.href} className="corp-row__btn">
                  {row.action}
                </Link>
              </div>
            </div>
            <div className="corp-row__more">
              <div className="corp-row__more-clip">
                <div className="corp-row__more-body">
                  <Image src={row.image} alt="" width={330} height={198} className="corp-row__img photo" />
                  <div className="corp-row__copy">
                    {row.figure && (
                      <p className="flex items-end gap-[15px]">
                        <span className="h2-size">{row.figure.value}</span>
                        <span className="mb-[10px] font-medium text-slate">{row.figure.label}</span>
                      </p>
                    )}
                    {row.lead && <p className="corp-row__for">{row.lead}</p>}
                    <p className="corp-row__text">{row.text}</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
