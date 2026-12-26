"use client";

import { useEffect, useRef } from "react";

// Draw the two folds once at display resolution. The entrance animation
// moves the finished canvas without redrawing thousands of points per frame.
export function Waves() {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const element = canvas.current!;
    const ctx = element.getContext("2d");
    if (!ctx) return;
    function draw(context: CanvasRenderingContext2D) {
      const w = element.clientWidth, h = element.clientHeight;
      const density = Math.min(2, window.devicePixelRatio || 1);
      element.width = Math.round(w * density);
      element.height = Math.round(h * density);
      context.scale(density, density);
      const colors = getComputedStyle(element);
      const bright = colors.getPropertyValue("--lime");
      const soft = colors.getPropertyValue("--wave-low");
      const reach = Math.min(w * .45, h * 1.35);
      const rows = Math.round(Math.min(58, Math.max(32, w / 21)));
      const columns = Math.max(1, Math.round(reach / (w < 720 ? 3.5 : 5)));
      for (const side of [-1, 1]) {
        context.save();
        if (side === 1) {
          context.translate(w, 0);
          context.scale(-1, 1);
        }
        for (let j = 0; j <= rows; j++) {
          const v = j / rows;
          for (let i = 0; i <= columns; i++) {
            const t = i / columns;
            const phase = t * 6.7 + v * 2.5 + side * .8;
            const ridge = Math.sin(phase) * (.15 + v * .05);
            const y = h * (.4 + t * .52 + (v - .5) * .34 + ridge);
            const x = reach * (t + .08 * Math.sin(v * 3.5 + t * 5) - .07);
            const light = (.5 + .5 * Math.cos(phase - 3.75)) ** 3;
            const fade = (1 - t) ** 1.35 * Math.sin(v * Math.PI) ** .45;
            const radius = .65 + light * .67;
            context.fillStyle = light > .22 ? bright : soft;
            context.globalAlpha = (.48 + light * .52) * fade;
            context.beginPath();
            context.arc(x, y, radius, 0, 2 * Math.PI);
            context.fill();
          }
        }
        context.restore();
      }
    }
    const observer = new ResizeObserver(() => draw(ctx));
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  return <canvas ref={canvas} className="waves" aria-hidden="true" />;
}
