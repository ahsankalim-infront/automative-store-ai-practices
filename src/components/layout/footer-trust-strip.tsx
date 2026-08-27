"use client";

import type { LucideIcon } from "lucide-react";
import { StaggerGrid, StaggerGridItem } from "@/components/motion/stagger-grid";

interface TrustBadge {
  icon: LucideIcon;
  label: string;
  sub: string;
}

export function FooterTrustStrip({ badges }: { badges: TrustBadge[] }) {
  return (
    <StaggerGrid className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 sm:gap-6">
      {badges.map(({ icon: Icon, label, sub }) => (
        <StaggerGridItem key={label}>
          <div className="flex items-center gap-3 min-w-0">
            <div className="h-10 w-10 rounded-xl bg-primary/20 flex items-center justify-center shrink-0">
              <Icon className="h-5 w-5 text-primary" />
            </div>
            <div>
              <p className="text-sm font-semibold text-white">{label}</p>
              <p className="text-xs text-gray-400">{sub}</p>
            </div>
          </div>
        </StaggerGridItem>
      ))}
    </StaggerGrid>
  );
}
