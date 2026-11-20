"use client";

import type { CSSProperties } from "react";

const COLORS = ["#d79a3b", "#7e9d83", "#b0816f", "#7fa3a6", "#c0523b", "#a9442e"];

export function Celebration({ show }: { show: boolean }) {
  if (!show) return null;
  return (
    <div className="celebration" aria-hidden="true">
      {Array.from({ length: 30 }).map((_, index) => {
        const x = ((index * 97) % 640) - 320;
        const y = 180 + ((index * 53) % 250);
        const rotation = ((index * 73) % 720) - 360;
        return (
          <span
            key={index}
            style={{
              background: COLORS[index % COLORS.length],
              "--cx": `${x}px`,
              "--cy": `${y}px`,
              "--cr": `${rotation}deg`,
              animationDelay: `${index * 12}ms`,
            } as CSSProperties}
          />
        );
      })}
    </div>
  );
}
