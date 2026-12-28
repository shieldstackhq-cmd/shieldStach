"use client";

import { useEffect, useRef } from "react";

export function BrandArtwork() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!ref.current) return;

    const container = ref.current;
    const svgNS = "http://www.w3.org/2000/svg";

    // Create SVG with moving gradient and floating elements
    const svg = document.createElementNS(svgNS, "svg");
    svg.setAttribute("viewBox", "0 0 400 300");
    svg.setAttribute("width", "100%");
    svg.setAttribute("height", "100%");
    svg.setAttribute("preserveAspectRatio", "xMidYMid meet");
    svg.setAttribute("role", "img");
    svg.setAttribute("aria-hidden", "true");

    // Moving gradient background
    const defs = document.createElementNS(svgNS, "defs");
    const gradient = document.createElementNS(svgNS, "linearGradient");
    gradient.setAttribute("id", "moving-gradient");
    gradient.setAttribute("x1", "0%");
    gradient.setAttribute("y1", "0%");
    gradient.setAttribute("x2", "100%");
    gradient.setAttribute("y2", "100%");

    const stop1 = document.createElementNS(svgNS, "stop");
    stop1.setAttribute("offset", "0%");
    stop1.setAttribute("stop-color", "#0A0A0A");
    gradient.appendChild(stop1);

    const stop2 = document.createElementNS(svgNS, "stop");
    stop2.setAttribute("offset", "100%");
    stop2.setAttribute("stop-color", "#1A1A1A");
    gradient.appendChild(stop2);

    defs.appendChild(gradient);
    svg.appendChild(defs);

    // Floating geometric shapes
    const shapes = ["circle", "ellipse", "polygon"].map((shapeType) => {
      const shape = document.createElementNS(svgNS, shapeType);
      const size = Math.random() * 40 + 20;
      const x = Math.random() * 360;
      const y = Math.random() * 260;
      const delay = Math.random() * 20;

      if (shapeType === "circle") {
        shape.setAttribute("cx", String(x));
        shape.setAttribute("cy", String(y));
        shape.setAttribute("r", String(size / 2));
      } else if (shapeType === "ellipse") {
        shape.setAttribute("cx", String(x));
        shape.setAttribute("cy", String(y));
        shape.setAttribute("rx", String(size / 2));
        shape.setAttribute("ry", String(size / 3));
      } else {
        shape.setAttribute("points", x + "," + y + " " + (x + 30) + "," + (y + 20) + " " + (x - 20) + "," + (y + 40));
      }

      shape.setAttribute("fill", `rgba(255,255,255,${0.1 + Math.random() * 0.1})`);
      shape.setAttribute("class", "float-shape");
      shape.style.animation = `float-${Math.random() * 10}s ${Math.random() > 0.5 ? "alternate" : "reverse"} infinite ease-in-out`;
      return shape;
    });

    shapes.forEach((shape) => svg.appendChild(shape));

    // Add keyframes for float animation
    const style = document.createElement("style");
    style.textContent = `
      @keyframes float-0 { from { transform: translate(0, 0); } to { transform: translate(30px, 30px); } }
      @keyframes float-1 { from { transform: translate(0, 0); } to { transform: translate(-30px, -30px); } }
      @keyframes float-2 { from { transform: translate(0, 0); } to { transform: translate(20px, -20px); } }
      @keyframes float-3 { from { transform: translate(0, 0); } to { transform: translate(-20px, 20px); } }
      .float-shape { animation-play-state: running; }
    `;
    document.head.appendChild(style);

    container.appendChild(svg);

    return () => {
      container.innerHTML = "";
      document.head.removeChild(style);
    };
  }, []);

  return (
    <div
      ref={ref}
      className="relative aspect-[4/3] rounded-2xl bg-gradient-to-br from-purple-600/30 via-purple-500/10 to-purple-400/20 border border-white/12 overflow-hidden"
    />
  );
}