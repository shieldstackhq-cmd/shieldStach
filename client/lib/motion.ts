// Motion constants for ShieldX
// Skill: build-awwwards-quality-sites section 4 — motion with narrative role, prefers-reduced-motion

export const MOTION = {
  duration: 500,
  ease: "cubic-bezier(0.16, 1, 0.3, 1)",
  stagger: 50,
  reducedMotionDuration: 0.01,
} as const;

export const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

export function prefersReducedMotion(): boolean {
  if (typeof window === "undefined") return false;
  return window.matchMedia(REDUCED_MOTION_QUERY).matches;
}

export function getTransitionStyle(duration = MOTION.duration, delay = 0): React.CSSProperties {
  if (prefersReducedMotion()) {
    return { transitionDuration: `${MOTION.reducedMotionDuration}ms` };
  }
  return {
    transitionDuration: `${duration}ms`,
    transitionDelay: `${delay}ms`,
    transitionTimingFunction: MOTION.ease,
  };
}