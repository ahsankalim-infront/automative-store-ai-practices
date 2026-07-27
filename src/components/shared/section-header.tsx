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
  title, subtitle, viewAllHref, viewAllLabel = "View All",
  centered, className, badge, dark,
}: SectionHeaderProps) {
  return (
    <div className={cn(
      "flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between mb-6 sm:mb-8",
      centered && "items-center text-center sm:flex-col",
      className
    )}>
      <div className={cn("min-w-0", centered && "flex flex-col items-center")}>
        {badge && (
          <span className={cn(
            "inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.15em] mb-2 sm:mb-3",
            dark ? "text-primary" : "text-primary"
          )}>
            <span className="h-px w-6 bg-primary/60" />
            {badge}
            {centered && <span className="h-px w-6 bg-primary/60" />}
          </span>
        )}
        <h2 className={cn(
          "text-xl xs:text-2xl sm:text-3xl md:text-4xl font-black leading-tight tracking-tight",
          dark ? "text-white" : "text-foreground"
        )}>
          {title}
        </h2>
        {subtitle && (
          <p className={cn(
            "mt-2 text-sm md:text-base max-w-xl leading-relaxed",
            dark ? "text-gray-400" : "text-gray-500 dark:text-gray-400",
            centered && "mx-auto"
          )}>
            {subtitle}
          </p>
        )}
      </div>
      {viewAllHref && (
        <Link
          href={viewAllHref}
          className={cn(
            "inline-flex items-center gap-1.5 text-sm font-semibold transition-all duration-200 shrink-0 self-start sm:self-auto",
            "px-3.5 py-1.5 sm:px-4 sm:py-2 rounded-full border border-border hover:border-primary hover:text-primary hover:gap-2.5",
            dark ? "border-white/20 text-white hover:bg-white/5" : "text-primary bg-primary/5 hover:bg-primary/10"
          )}
        >
          {viewAllLabel}
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      )}
    </div>
  );
}
