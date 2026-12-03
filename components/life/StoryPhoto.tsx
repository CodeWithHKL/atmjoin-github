import Image from "next/image";
import { ImageIcon } from "lucide-react";
import type { StoryDetail } from "./storyDetails";

// The second photo, of them at work. Until the owner supplies it, an empty frame of the same size holds its place.
export function StoryPhoto({ image, name }: { image: StoryDetail["workImage"]; name: string }) {
  return (
    <figure>
      {image ? (
        <div className="relative aspect-[16/10] overflow-hidden border border-(--line)">
          <Image
            src={image.src}
            alt={image.alt}
            fill
            sizes="(min-width: 768px) 48rem, 100vw"
            className="object-cover"
            style={{
              objectPosition: image.position,
              transform: image.zoom ? `scale(${image.zoom})` : undefined,
              transformOrigin: image.position,
            }}
          />
        </div>
      ) : (
        <div className="flex aspect-[16/10] flex-col items-center justify-center gap-3 border-2 border-dashed border-(--line) bg-(--sub) text-(--muted)">
          <ImageIcon size={40} aria-hidden />
          <span className="text-sm font-semibold uppercase tracking-wider">Photo coming soon</span>
        </div>
      )}
      <figcaption className="mt-2 text-sm text-(--muted)">
        {image?.caption ?? `${name} at work.`}
      </figcaption>
    </figure>
  );
}
