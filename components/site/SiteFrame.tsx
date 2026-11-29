"use client";

import type { PointerEvent as ReactPointerEvent, ReactNode } from "react";
import { SkipLink } from "./SkipLink";
import "./site.css";

const WIPE_TARGETS =
  ".nd-tab-item, .nd-btn-wipe, .nd-branch-btn, .nd-branch-card, .nd-track-card, .nd-intake-card, .nd-icon-btn, .nd-burger, .nd-mobile a, .nd-mobile summary";

// The page frame: the wipe-effect direction follows the side the pointer enters, for every wipe element on the page
export function SiteFrame({ children }: { children: ReactNode }) {
  const setWipeOrigin = (e: ReactPointerEvent<HTMLElement>) => {
    const target = e.target as Element;
    const sub = target.closest<HTMLElement>(".nd-sub");
    if (!sub && target.closest(".nd-panel")) return;
    const el = sub ?? target.closest<HTMLElement>(WIPE_TARGETS);
    if (!el || el.contains(e.relatedTarget as Node | null)) return;
    const r = el.getBoundingClientRect();
    el.style.setProperty("--o", e.clientX < r.left + r.width / 2 ? "left" : "right");
  };

  return (
    <div className="min-h-screen" onPointerOver={setWipeOrigin} onPointerOut={setWipeOrigin}>
      <SkipLink />
      {children}
    </div>
  );
}
