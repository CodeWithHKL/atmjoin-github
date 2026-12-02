import type { CSSProperties } from "react";

// Digital camo from three mask files (made by scripts/generate-patterns.mjs), each filled with a colour token, so the
// pattern stays in the theme's colours and costs the page nothing but three cached requests.
const TILE = "576px 288px";
const LAYERS = [
  { tone: 1, colour: "var(--camo-2)" },
  { tone: 2, colour: "var(--camo-3)" },
  { tone: 3, colour: "var(--camo-4)" },
] as const;

const layerStyle = (tone: number, colour: string): CSSProperties => {
  const mask = `url(/camo/tone-${tone}.svg)`;
  return {
    background: colour,
    maskImage: mask,
    WebkitMaskImage: mask,
    maskSize: TILE,
    WebkitMaskSize: TILE,
    maskRepeat: "repeat",
    WebkitMaskRepeat: "repeat",
  };
};

// Decorative only. Fills its positioned parent, behind the content.
export function CamoBackground() {
  return (
    <div aria-hidden className="absolute inset-0 -z-10 bg-(--camo-1)">
      {LAYERS.map((layer) => (
        <div key={layer.tone} className="absolute inset-0" style={layerStyle(layer.tone, layer.colour)} />
      ))}
    </div>
  );
}
