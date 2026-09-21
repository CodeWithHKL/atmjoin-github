// Shared look for the charts. Every colour is a CSS variable from app/globals.css, so light and dark follow the theme.

export const AXIS_TICK = { fill: "var(--muted)", fontSize: 12 } as const;

export const GRID_STROKE = "var(--viz-grid)";
export const AXIS_STROKE = "var(--viz-axis)";

export const TOOLTIP_STYLE = {
  contentStyle: {
    background: "var(--bg)",
    border: "1px solid var(--line)",
    color: "var(--fg)",
    borderRadius: 0,
  },
  labelStyle: { color: "var(--fg)", fontWeight: 700 },
  itemStyle: { color: "var(--fg)" },
} as const;

// Hovering a bar only tints the row behind it; the bars themselves keep their colour
export const BAR_CURSOR = { fill: "var(--sub)" } as const;

// A 2px ring in the surface colour keeps neighbouring fills apart without a legend colour clash
export const SEGMENT_GAP = { stroke: "var(--bg)", strokeWidth: 2 } as const;
