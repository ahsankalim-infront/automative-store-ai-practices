import { cn } from "@/lib/utils";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

interface SectionHeaderProps {
  title: string;
  subtitle?: string;
  viewAllHref?: string;
  viewAllLabel?: string;
  centered?: boolean;
  className?: string;
  badge?: string;
  dark?: boolean;
}

export function SectionHeader({
  title,
  subtitle,
  viewAllHref,
  viewAllLabel = "View All",
  centered,
  className,
  badge,
  dark,
}: SectionHeaderProps) {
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
      {viewAllHref && (
        <Link
          href={viewAllHref}
          className={cn(
            "inline-flex items-center gap-1.5 text-sm font-semibold transition-all duration-200 shrink-0",
            "px-3.5 py-1.5 sm:px-4 sm:py-2 rounded-full border border-border hover:border-primary hover:text-primary hover:gap-2.5",
            centered ? "self-center" : "self-start sm:self-auto",
            dark
              ? "border-white/20 text-white hover:bg-white/5"
              : "text-primary bg-primary/5 hover:bg-primary/10"
          )}
        >
          {viewAllLabel}
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      )}
    </div>
  );
}
