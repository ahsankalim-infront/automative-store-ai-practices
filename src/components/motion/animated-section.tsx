"use client";

import { motion, useReducedMotion } from "framer-motion";
import { cn } from "@/lib/utils";
import {
  blurUp,
  fadeIn,
  fadeUp,
  scaleIn,
  viewportSection,
} from "@/lib/motion/presets";
import type { Variants } from "framer-motion";

type SectionVariant = "fadeUp" | "fade" | "scale" | "blurUp";
type AnimatedTag = "section" | "div";

const variantMap: Record<SectionVariant, Variants> = {
  fadeUp,
  fade: fadeIn,
  scale: scaleIn,
  blurUp,
};

interface AnimatedSectionProps {
  children: React.ReactNode;
  className?: string;
  variant?: SectionVariant;
  /** Animate on mount (hero) vs when scrolled into view */
  onMount?: boolean;
  delay?: number;
  as?: AnimatedTag;
}

export function AnimatedSection({
  children,
  className,
  variant = "blurUp",
  onMount = false,
  delay = 0,
  as = "section",
}: AnimatedSectionProps) {
  const reduceMotion = useReducedMotion();
  const Tag = as === "div" ? "div" : "section";

  if (reduceMotion) {
    return <Tag className={className}>{children}</Tag>;
  }

  const motionProps = onMount
    ? { initial: "hidden" as const, animate: "visible" as const }
    : {
        initial: "hidden" as const,
        whileInView: "visible" as const,
        viewport: viewportSection,
      };

  const shared = {
    variants: variantMap[variant],
    transition: { delay },
    className: cn("w-full min-w-0", className),
    ...motionProps,
  };

  if (as === "div") {
    return <motion.div {...shared}>{children}</motion.div>;
  }

  return <motion.section {...shared}>{children}</motion.section>;
}
