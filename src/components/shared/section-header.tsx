import { cn } from "@/lib/utils";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

interface SectionHeaderProps {
  title: string;
  subtitle?: string;
  viewAllHref?: string;
  viewAllLabel?: string;
  /** @default bottom — View All renders below the section content via SectionViewAll */
  viewAllPosition?: "header" | "bottom";
  centered?: boolean;
  className?: string;
  badge?: string;
  dark?: boolean;
}

function viewAllLinkClass(centered?: boolean, dark?: boolean) {
  return cn(
    "inline-flex items-center gap-2 text-sm font-semibold transition-all duration-200",
    "px-5 py-2.5 sm:px-6 sm:py-3 rounded-full border",
    "hover:border-primary hover:text-primary hover:gap-2.5",
    centered ? "mx-auto" : "",
    dark
      ? "border-white/20 text-white hover:bg-white/10 bg-white/5"
      : "text-primary bg-primary/5 border-primary/20 hover:bg-primary/10"
  );
}

export function SectionViewAll({
  href,
  label = "View All",
  centered,
  dark,
  className,
}: {
  href: string;
  label?: string;
  centered?: boolean;
  dark?: boolean;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "mt-8 sm:mt-10 w-full min-w-0",
        centered ? "flex justify-center" : "flex justify-center sm:justify-end",
        className
      )}
    >
      <Link href={href} className={viewAllLinkClass(centered, dark)}>
        {label}
        <ArrowRight className="h-4 w-4" />
      </Link>
    </div>
  );
}

export function SectionHeader({
  title,
  subtitle,
  viewAllHref,
  viewAllLabel = "View All",
  viewAllPosition = "bottom",
  centered,
  className,
  badge,
  dark,
}: SectionHeaderProps) {
  const showViewAllInHeader = viewAllHref && viewAllPosition === "header";

  return (
    <div
      className={cn(
        "flex mb-6 sm:mb-8 w-full min-w-0",
        centered
          ? "flex-col items-center text-center gap-3"
          : "flex-col gap-3 sm:flex-row sm:items-end sm:justify-between",
        className
      )}
    >
      <div className={cn("min-w-0", centered && "flex flex-col items-center w-full")}>
        {badge && (
          <span
            className={cn(
              "inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.15em] mb-2 sm:mb-3",
              centered && "justify-center",
              dark ? "text-primary" : "text-primary"
            )}
          >
            <span className="h-px w-6 bg-primary/60" />
            {badge}
            {centered && <span className="h-px w-6 bg-primary/60" />}
          </span>
        )}
        <h2
          className={cn(
            "text-xl xs:text-2xl sm:text-3xl md:text-4xl font-black leading-tight tracking-tight",
            centered && "w-full text-center",
            dark ? "text-white" : "text-foreground"
          )}
        >
          {title}
        </h2>
        {subtitle && (
          <p
            className={cn(
              "mt-2 text-sm md:text-base max-w-xl leading-relaxed",
              dark ? "text-gray-400" : "text-gray-500 dark:text-gray-400",
              centered && "mx-auto text-center"
            )}
          >
            {subtitle}
          </p>
        )}
      </div>
      {showViewAllInHeader && (
        <Link
          href={viewAllHref}
          className={cn(viewAllLinkClass(centered, dark), "shrink-0 self-start sm:self-auto")}
        >
          {viewAllLabel}
          <ArrowRight className="h-4 w-4" />
        </Link>
      )}
    </div>
  );
}
