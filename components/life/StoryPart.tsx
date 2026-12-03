import type { ReactNode } from "react";

// One titled part of a story page
export function StoryPart({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div>
      <h2 className="font-(family-name:--font-rajdhani) text-3xl font-bold uppercase tracking-tight text-(--fg) sm:text-4xl">
        {title}
      </h2>
      {children}
    </div>
  );
}
