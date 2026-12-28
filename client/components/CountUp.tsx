"use client";

import { useEffect, useRef, useState } from "react";

export function CountUp({ targetNumber, className }: { targetNumber: number; className?: string }) {
  const [display, setDisplay] = useState(0);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          let current = 0;
          const increment = targetNumber / 60;
          const step = setInterval(() => {
            current += increment;
            if (current >= targetNumber) {
              current = targetNumber;
              clearInterval(step);
            }
            setDisplay(Math.ceil(current));
          }, 16);
          observer.disconnect();
        }
      },
      { threshold: 0.5 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [targetNumber]);

  return <span ref={ref} className={className}>{display}</span>;
}