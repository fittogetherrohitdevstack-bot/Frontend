/**
 * FitTogether Centralized Motion System
 * Standardized Framer Motion variants, easing curves, and durations.
 * Designed for mobile-first athletic performance, zero layout shift, and reduced-motion compliance.
 */

export const isReducedMotion = () => {
  if (typeof window === "undefined") return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
};

export const MOTION_DURATIONS = {
  instant: 0.1,
  fast: 0.16,
  normal: 0.24,
  moderate: 0.35,
  hero: 0.5,
};

export const MOTION_EASINGS = {
  easeOutExpo: [0.16, 1, 0.3, 1],
  easeInOutQuint: [0.83, 0, 0.17, 1],
  athleticSpring: { type: "spring", stiffness: 420, damping: 28 },
  snappySpring: { type: "spring", stiffness: 500, damping: 30, mass: 0.8 },
  smoothSpring: { type: "spring", stiffness: 320, damping: 28 },
  bouncySpring: { type: "spring", stiffness: 380, damping: 18 },
};

/**
 * Standard Page Transitions
 */
export const pageVariants = {
  initial: {
    opacity: 0,
    y: isReducedMotion() ? 0 : 6,
  },
  animate: {
    opacity: 1,
    y: 0,
    transition: {
      duration: MOTION_DURATIONS.fast,
      ease: MOTION_EASINGS.easeOutExpo,
    },
  },
  exit: {
    opacity: 0,
    y: isReducedMotion() ? 0 : -4,
    transition: {
      duration: MOTION_DURATIONS.instant,
      ease: "easeIn",
    },
  },
};

/**
 * Stagger Container & Child Items
 */
export const staggerContainerVariants = {
  hidden: { opacity: 0 },
  visible: (custom = {}) => ({
    opacity: 1,
    transition: {
      staggerChildren: custom.stagger || 0.045,
      delayChildren: custom.delay || 0.02,
    },
  }),
};

export const cardItemVariants = {
  hidden: {
    opacity: 0,
    y: isReducedMotion() ? 0 : 10,
    scale: isReducedMotion() ? 1 : 0.98,
  },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: {
      type: "spring",
      stiffness: 400,
      damping: 26,
    },
  },
};

/**
 * Modal & Bottom Sheet Drawers
 */
export const modalBackdropVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { duration: MOTION_DURATIONS.fast },
  },
  exit: {
    opacity: 0,
    transition: { duration: MOTION_DURATIONS.instant },
  },
};

export const modalDialogVariants = {
  hidden: {
    opacity: 0,
    scale: isReducedMotion() ? 1 : 0.95,
    y: isReducedMotion() ? 0 : 12,
  },
  visible: {
    opacity: 1,
    scale: 1,
    y: 0,
    transition: {
      type: "spring",
      stiffness: 450,
      damping: 30,
    },
  },
  exit: {
    opacity: 0,
    scale: isReducedMotion() ? 1 : 0.96,
    y: isReducedMotion() ? 0 : 8,
    transition: { duration: MOTION_DURATIONS.instant },
  },
};

export const drawerBottomVariants = {
  hidden: {
    y: "100%",
    opacity: 0.8,
  },
  visible: {
    y: 0,
    opacity: 1,
    transition: {
      type: "spring",
      stiffness: 350,
      damping: 32,
    },
  },
  exit: {
    y: "100%",
    opacity: 0,
    transition: {
      duration: MOTION_DURATIONS.fast,
      ease: [0.32, 0.72, 0, 1],
    },
  },
};

/**
 * Micro-Interactions (Buttons, Cards, Chips)
 */
export const buttonPressProps = {
  whileTap: isReducedMotion() ? {} : { scale: 0.96 },
  transition: { duration: 0.08 },
};

export const cardHoverProps = {
  whileHover: isReducedMotion() ? {} : { y: -2 },
  whileTap: isReducedMotion() ? {} : { scale: 0.98 },
  transition: { type: "spring", stiffness: 450, damping: 25 },
};

/**
 * Tab Sliding Indicator Spring
 */
export const tabIndicatorTransition = {
  type: "spring",
  stiffness: 480,
  damping: 32,
};
