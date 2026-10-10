import { SparkleIcon } from "@/components/ui/icons";
import { cn } from "@/lib/utils";

/**
 * Dark hero background: guide lines at the navbar edges, two rings, sparkles
 * and glows (the reference's hero/inner background images, rebuilt in CSS).
 */
export function Backdrop({ variant = "home" }: { variant?: "home" | "inner" }) {
  return (
    <div className="hero__backdrop" aria-hidden="true">
      <div className="hero__lines" />
      <div className={cn("hero__ring hero__ring--outer", variant === "inner" && "hero__ring--low")} />
      <div className={cn("hero__ring hero__ring--inner", variant === "inner" && "hero__ring--low")} />
      {variant === "home" && <div className="hero__panel" />}
      <SparkleIcon className="hero__sparkle" style={{ left: "10%", top: variant === "home" ? "27.5%" : "38%" }} />
      <SparkleIcon
        className="hero__sparkle"
        style={{ left: "calc(50% + var(--nav-width) / 2)", top: variant === "home" ? "47%" : "58%", animationDelay: "1.6s" }}
      />
      <div className={cn("hero__glow", variant === "inner" && "hero__glow--inner")} />
    </div>
  );
}
