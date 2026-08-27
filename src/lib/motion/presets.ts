import type { Transition, Variants } from "framer-motion";

/** Modern ease-out curve — smooth deceleration */
export const easeSmooth = [0.22, 1, 0.36, 1] as const;
export const easeOutExpo = [0.16, 1, 0.3, 1] as const;

export const springSnappy: Transition = {
  type: "spring",
  stiffness: 420,
  damping: 32,
  mass: 0.75,
};

export const springSoft: Transition = {
  type: "spring",
  stiffness: 280,
  damping: 26,
  mass: 0.9,
};

export const springBouncy: Transition = {
  type: "spring",
  stiffness: 340,
  damping: 22,
  mass: 0.85,
};

export const tweenMedium: Transition = {
  duration: 0.55,
  ease: easeSmooth,
};

export const tweenFast: Transition = {
  duration: 0.38,
  ease: easeSmooth,
};

export const viewportSection = {
  once: true,
  margin: "-48px 0px -32px 0px",
  amount: 0.12 as const,
};

export const viewportTight = {
  once: true,
  margin: "-24px 0px",
  amount: 0.2 as const,
};

export const fadeUp: Variants = {
  hidden: { opacity: 0, y: 32 },
  visible: {
    opacity: 1,
    y: 0,
    transition: springSoft,
  },
};

export const blurUp: Variants = {
  hidden: { opacity: 0, y: 24, filter: "blur(8px)" },
  visible: {
    opacity: 1,
    y: 0,
    filter: "blur(0px)",
    transition: { ...tweenMedium, ease: easeOutExpo },
  },
};

export const fadeIn: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: tweenFast,
  },
};

export const scaleIn: Variants = {
  hidden: { opacity: 0, scale: 0.94 },
  visible: {
    opacity: 1,
    scale: 1,
    transition: springSoft,
  },
};

export const slideDown: Variants = {
  hidden: { opacity: 0, y: -16, filter: "blur(4px)" },
  visible: {
    opacity: 1,
    y: 0,
    filter: "blur(0px)",
    transition: springSnappy,
  },
};

export const pageTransition: Variants = {
  initial: { opacity: 0, y: 18, filter: "blur(6px)" },
  animate: {
    opacity: 1,
    y: 0,
    filter: "blur(0px)",
    transition: { duration: 0.45, ease: easeOutExpo },
  },
  exit: {
    opacity: 0,
    y: -12,
    filter: "blur(4px)",
    transition: { duration: 0.3, ease: easeSmooth },
  },
};

export const staggerContainer: Variants = {
  hidden: {},
  visible: {
    transition: {
      staggerChildren: 0.06,
      delayChildren: 0.05,
    },
  },
};

export const staggerContainerFast: Variants = {
  hidden: {},
  visible: {
    transition: {
      staggerChildren: 0.04,
      delayChildren: 0.02,
    },
  },
};

export const staggerItem: Variants = {
  hidden: { opacity: 0, y: 22, scale: 0.97 },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: springSoft,
  },
};

export const staggerItemBlur: Variants = {
  hidden: { opacity: 0, y: 18, filter: "blur(6px)" },
  visible: {
    opacity: 1,
    y: 0,
    filter: "blur(0px)",
    transition: { duration: 0.5, ease: easeOutExpo },
  },
};

export const headerStagger: Variants = {
  hidden: {},
  visible: {
    transition: { staggerChildren: 0.08, delayChildren: 0.04 },
  },
};

export const headerBadge: Variants = {
  hidden: { opacity: 0, y: 10, scaleX: 0.85 },
  visible: {
    opacity: 1,
    y: 0,
    scaleX: 1,
    transition: springSoft,
  },
};

export const headerTitle: Variants = {
  hidden: { opacity: 0, y: 20 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { ...springSoft, delay: 0.02 },
  },
};

export const headerSubtitle: Variants = {
  hidden: { opacity: 0, y: 14 },
  visible: {
    opacity: 1,
    y: 0,
    transition: tweenMedium,
  },
};

export const fabEnter: Variants = {
  hidden: { opacity: 0, scale: 0.5, y: 20 },
  visible: {
    opacity: 1,
    scale: 1,
    y: 0,
    transition: { ...springBouncy, delay: 0.5 },
  },
};

export const cardHover = {
  y: -6,
  transition: springSnappy,
};

export const heroSlide = (direction: number): Variants => ({
  enter: {
    opacity: 0,
    x: direction >= 0 ? 48 : -48,
    scale: 1.03,
    filter: "blur(6px)",
  },
  center: {
    opacity: 1,
    x: 0,
    scale: 1,
    filter: "blur(0px)",
    transition: { duration: 0.6, ease: easeOutExpo },
  },
  exit: {
    opacity: 0,
    x: direction >= 0 ? -36 : 36,
    scale: 0.98,
    filter: "blur(4px)",
    transition: { duration: 0.38, ease: easeSmooth },
  },
});

export const heroTextStagger: Variants = {
  hidden: {},
  visible: {
    transition: { staggerChildren: 0.07, delayChildren: 0.12 },
  },
};

export const heroTextItem: Variants = {
  hidden: { opacity: 0, y: 16, filter: "blur(4px)" },
  visible: {
    opacity: 1,
    y: 0,
    filter: "blur(0px)",
    transition: { duration: 0.45, ease: easeOutExpo },
  },
};
