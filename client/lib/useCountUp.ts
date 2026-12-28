"use client";

import { useEffect, useRef, useState } from "react";

export function useCountUp(target: number, options = { duration: 1000 }): number {
  const [display, setDisplay] = useState(0);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!ref.current) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          let current = 0;
          const end = target;
          const startTime = performance.now();

          function update() {
            if (prefersReducedMotion()) {
              setDisplay(end);
              observer.disconnect();
              return;
            }

            const elapsed = performance.now() - startTime;
            const progress = Math.min(elapsed / options.duration, 1);
            const easeOut = 1 - Math.pow(1 - progress, 3);
            const currentNum = Math.round(end * easeOut);
            setDisplay(currentNum);

            if (progress < 1) {
              requestAnimationFrame(update);
            } else {
              setDisplay(end);
              observer.disconnect();
            }
          }

          requestAnimationFrame(update);
          observer.disconnect();
        }
      },
      { threshold: 0.5 }
    );

    observer.observe(ref.current);
    return () => observer.disconnect();
  }, [target, options.duration]);

  return display;
}

function prefersReducedMotion(): boolean {
  if (typeof window === "undefined") return false;
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}