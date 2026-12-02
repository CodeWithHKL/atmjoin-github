import type { CSSProperties } from "react";

// Digital camo from three mask files (made by scripts/generate-patterns.mjs), each filled with a colour token, so the
// pattern stays in the theme's colours and costs the page nothing but three cached requests.
const TILE = "576px 288px";
const LAYERS = [
  { tone: 1, colour: "var(--camo-2)" },
  { tone: 2, colour: "var(--camo-3)" },
  { tone: 3, colour: "var(--camo-4)" },
] as const;

// Faint version in one colour (a branch's colour): three steps of that colour over the page's own background, kept low so
// body and muted text stay above AA contrast in both themes.
const TINT_LAYERS = [
  { tone: 1, percent: 5 },
  { tone: 2, percent: 9 },
  { tone: 3, percent: 13 },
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

type CamoBackgroundProps = {
  // A colour token or value. Leave out for the dark olive camo.
  tint?: string;
};

// Decorative only. Fills its positioned parent, behind the content.
export function CamoBackground({ tint }: CamoBackgroundProps) {
  if (tint) {
    return (
      <div aria-hidden className="absolute inset-0 -z-10">
        {TINT_LAYERS.map((layer) => (
          <div
            key={layer.tone}
            className="absolute inset-0"
            style={layerStyle(
              layer.tone,
              `color-mix(in srgb, ${tint} ${layer.percent}%, transparent)`,
            )}
          />
        ))}
      </div>
    );
  }
  return (
    <div aria-hidden className="absolute inset-0 -z-10 bg-(--camo-1)">
      {LAYERS.map((layer) => (
        <div
          key={layer.tone}
          className="absolute inset-0"
          style={layerStyle(layer.tone, layer.colour)}
        />
      ))}
    </div>
  );
}
