"use client";

import { motion, useReducedMotion } from "framer-motion";
import { cn } from "@/lib/utils";
import {
  staggerContainer,
  staggerContainerFast,
  staggerItem,
  staggerItemBlur,
  viewportSection,
} from "@/lib/motion/presets";

interface StaggerGridProps {
  children: React.ReactNode;
  className?: string;
  as?: "div" | "ul";
  /** Faster stagger for dense grids (brands, categories) */
  fast?: boolean;
}

export function StaggerGrid({
  children,
  className,
  as = "div",
  fast = false,
}: StaggerGridProps) {
  const reduceMotion = useReducedMotion();
  const Plain = as;

  if (reduceMotion) {
    return <Plain className={className}>{children}</Plain>;
  }

  const Tag = as === "ul" ? motion.ul : motion.div;

  return (
    <Tag
      variants={fast ? staggerContainerFast : staggerContainer}
      initial="hidden"
      whileInView="visible"
      viewport={viewportSection}
      className={className}
    >
      {children}
    </Tag>
  );
}

export function StaggerGridItem({
  children,
  className,
  as = "div",
  blur = false,
}: {
  children: React.ReactNode;
  className?: string;
  as?: "div" | "li";
  blur?: boolean;
}) {
  const reduceMotion = useReducedMotion();
  const Plain = as;

  if (reduceMotion) {
    return <Plain className={className}>{children}</Plain>;
  }

  const Tag = as === "li" ? motion.li : motion.div;

  return (
    <Tag variants={blur ? staggerItemBlur : staggerItem} className={cn(className)}>
      {children}
    </Tag>
  );
}
