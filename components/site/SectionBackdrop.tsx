import Image from "next/image";

type SectionBackdropProps = {
  src: string;
  // Where the photo is anchored when it is cropped to the section, e.g. "50% 30%"
  focus?: string;
  tone: "band" | "navy";
};

// The scrim keeps light text above AA contrast on any photo; it is heavier on the left where
// the text sits. Colours come from the theme tokens, so nothing is hard-coded.
const SCRIM: Record<SectionBackdropProps["tone"], string> = {
  band: "from-(--band)/90 via-(--band)/80 to-(--band)/70",
  navy: "from-(--band-navy)/90 via-(--band-navy)/80 to-(--band-navy)/70",
};

// Decorative photo behind a section. The section needs "relative isolate overflow-hidden".
export function SectionBackdrop({ src, focus = "50% 50%", tone }: SectionBackdropProps) {
  return (
    <>
      <Image
        src={src}
        alt=""
        fill
        sizes="100vw"
        className="-z-20 object-cover"
        style={{ objectPosition: focus }}
      />
      <div aria-hidden className={`absolute inset-0 -z-10 bg-linear-to-r ${SCRIM[tone]}`} />
    </>
  );
}
