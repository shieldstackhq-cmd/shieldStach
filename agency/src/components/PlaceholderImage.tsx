import { useId } from "react";

type Palette = { a: string; b: string; blob: string; blob2: string };

const palettes: Palette[] = [
  { a: "#f3e3d8", b: "#e6c1ab", blob: "#e8422a", blob2: "#f7efe7" },
  { a: "#dfe6ef", b: "#b9c9dd", blob: "#2f5d8a", blob2: "#f0f3f8" },
  { a: "#e8eadc", b: "#c8d1b4", blob: "#5b7a45", blob2: "#f3f5ee" },
  { a: "#ece0ee", b: "#cdb7d9", blob: "#7a4a8f", blob2: "#f7f0f8" },
  { a: "#efe6da", b: "#dbc4a8", blob: "#b06a2c", blob2: "#faf5ee" },
  { a: "#e0e8e6", b: "#b7cdc8", blob: "#2f7a72", blob2: "#f1f7f6" },
];

type Props = {
  variant?: number;
  label?: string;
  className?: string;
};

export function PlaceholderImage({ variant = 0, label = "Placeholder image", className = "" }: Props) {
  const uid = useId().replace(/:/g, "");
  const p = palettes[Math.abs(variant) % palettes.length];
  const altVariant = Math.abs(variant) % palettes.length;

  return (
    <div className={`ph ${className}`.trim()} role="img" aria-label={label}>
      <svg viewBox="0 0 800 640" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <defs>
          <linearGradient id={`g-${uid}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor={p.a} />
            <stop offset="100%" stopColor={p.b} />
          </linearGradient>
          <filter id={`blur-${uid}`} x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur stdDeviation="70" />
          </filter>
        </defs>

        <rect width="800" height="640" fill={`url(#g-${uid})`} />

        {/* Soft abstract blobs */}
        <ellipse
          cx={altVariant % 2 === 0 ? 250 : 560}
          cy={altVariant % 2 === 0 ? 230 : 380}
          rx="260"
          ry="220"
          fill={p.blob}
          opacity="0.3"
          filter={`url(#blur-${uid})`}
        />
        <ellipse
          cx={altVariant % 2 === 0 ? 600 : 230}
          cy={altVariant % 2 === 0 ? 500 : 180}
          rx="240"
          ry="200"
          fill={p.blob2}
          opacity="0.55"
          filter={`url(#blur-${uid})`}
        />

        {/* Minimal editorial shapes */}
        <circle
          cx={altVariant % 2 === 0 ? 570 : 240}
          cy={altVariant % 2 === 0 ? 220 : 400}
          r="88"
          fill="none"
          stroke={p.blob}
          strokeOpacity="0.35"
          strokeWidth="2"
        />
        <rect
          x={altVariant % 2 === 0 ? 170 : 470}
          y={altVariant % 2 === 0 ? 380 : 150}
          width="180"
          height="120"
          rx="18"
          fill={p.blob}
          opacity="0.16"
        />
        <line
          x1="90"
          y1="90"
          x2="710"
          y2="90"
          stroke={p.blob}
          strokeOpacity="0.2"
          strokeWidth="1"
        />
      </svg>
    </div>
  );
}
