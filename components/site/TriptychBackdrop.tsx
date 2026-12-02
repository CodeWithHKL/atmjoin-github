import Image from "next/image";
import { BackdropScrim } from "./BackdropScrim";

type TriptychPanel = {
  src: string;
  focus: string;
};

type TriptychBackdropProps = {
  panels: [TriptychPanel, TriptychPanel, TriptychPanel];
  tone: "band" | "navy";
};

// Three photos side by side behind a section, one per service. On a phone only the first is
// shown, so the text keeps a calm background. The section needs "relative isolate overflow-hidden".
export function TriptychBackdrop({ panels, tone }: TriptychBackdropProps) {
  return (
    <>
      <div aria-hidden className="absolute inset-0 -z-20 grid grid-cols-1 sm:grid-cols-3">
        {panels.map((panel, panelPosition) => (
          <div
            key={panel.src}
            className={`relative ${panelPosition === 0 ? "" : "hidden sm:block"}`}
          >
            <Image
              src={panel.src}
              alt=""
              fill
              sizes="(min-width: 640px) 34vw, 100vw"
              className="object-cover"
              style={{ objectPosition: panel.focus }}
            />
          </div>
        ))}
      </div>
      <BackdropScrim tone={tone} />
    </>
  );
}
