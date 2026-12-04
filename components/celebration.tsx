"use client";

import type { CSSProperties } from "react";

const COLORS = ["#e6e9ec", "#94aac1", "#7fa58c", "#d5a13c", "#e06155", "#a4948a"];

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
