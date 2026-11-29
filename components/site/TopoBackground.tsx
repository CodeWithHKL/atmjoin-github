// Faint topographic contour lines from one mask file (made by scripts/generate-patterns.mjs), filled with a colour
// token so the lines follow the theme. Decorative only; fills its positioned parent, behind the content.
const MASK = "url(/topo/contours.svg)";
const TILE = "960px 480px";

export function TopoBackground() {
  return (
    <div
      aria-hidden
      className="absolute inset-0 -z-10 bg-(--topo-line)"
      style={{
        maskImage: MASK,
        WebkitMaskImage: MASK,
        maskSize: TILE,
        WebkitMaskSize: TILE,
        maskRepeat: "repeat",
        WebkitMaskRepeat: "repeat",
      }}
    />
  );
}
