import Image from "next/image";
import { BackdropScrim } from "./BackdropScrim";

type SectionBackdropProps = {
  src: string;
  // Where the photo is anchored when it is cropped to the section, e.g. "50% 30%"
  focus?: string;
  tone: "band" | "navy";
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
      <BackdropScrim tone={tone} />
    </>
  );
}
