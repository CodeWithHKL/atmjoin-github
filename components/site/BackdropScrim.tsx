type BackdropScrimProps = {
  tone: "band" | "navy";
};

// Keeps light text above AA contrast on any photo; heavier on the left where the text sits.
// Colours come from the theme tokens, so nothing is hard-coded.
const SCRIM: Record<BackdropScrimProps["tone"], string> = {
  band: "from-(--band)/90 via-(--band)/80 to-(--band)/70",
  navy: "from-(--band-navy)/90 via-(--band-navy)/80 to-(--band-navy)/70",
};

export function BackdropScrim({ tone }: BackdropScrimProps) {
  return <div aria-hidden className={`absolute inset-0 -z-10 bg-linear-to-r ${SCRIM[tone]}`} />;
}
