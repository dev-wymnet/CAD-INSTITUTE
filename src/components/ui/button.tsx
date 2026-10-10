import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { cn } from "@/lib/utils";
import { ArrowIcon } from "./icons";

type Variant = "accent" | "light" | "dark";

type Common = {
  variant?: Variant;
  block?: boolean;
  arrow?: boolean;
  children: ReactNode;
  className?: string;
};

/** Scalient primary-button anatomy: two labels swap while a circle rises. */
function Inner({ children, arrow }: { children: ReactNode; arrow: boolean }) {
  const label = (
    <>
      {children}
      {arrow && <ArrowIcon className="btn__icon" />}
    </>
  );
  return (
    <span className="btn__wrap">
      <span className="btn__text">{label}</span>
      <span className="btn__text btn__text--2" aria-hidden="true">
        {label}
      </span>
      <span className="btn__bg" aria-hidden="true" />
    </span>
  );
}

const classes = (variant: Variant, block?: boolean, className?: string) =>
  cn("btn", variant !== "dark" && `btn--${variant}`, block && "btn--block", className);

export function ButtonLink({
  href,
  variant = "accent",
  block,
  arrow = variant === "accent",
  className,
  children,
  ...rest
}: Common & { href: string } & Omit<ComponentProps<typeof Link>, "href" | "className" | "children">) {
  return (
    <Link href={href} className={classes(variant, block, className)} {...rest}>
      <Inner arrow={arrow}>{children}</Inner>
    </Link>
  );
}

export function Button({
  variant = "accent",
  block,
  arrow = variant === "accent",
  className,
  children,
  ...rest
}: Common & Omit<ComponentProps<"button">, "className" | "children">) {
  return (
    <button className={classes(variant, block, className)} {...rest}>
      <Inner arrow={arrow}>{children}</Inner>
    </button>
  );
}
