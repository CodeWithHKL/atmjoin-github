import Image from "next/image";
import type { ReactNode } from "react";

// The poster fills the page behind a centred glass card, on every screen size. A dark scrim keeps the card and the
// navbar readable over the bright picture.
export function AuthShell({
  title,
  intro,
  children,
}: {
  title: string;
  intro: string;
  children: ReactNode;
}) {
  return (
    <div className="relative isolate flex min-h-[calc(100dvh-4rem)] items-center justify-center overflow-hidden px-4 py-10 sm:px-8 xl:min-h-[calc(100dvh-88px)]">
      <Image
        src="/signup-bg.png"
        alt=""
        fill
        sizes="100vw"
        className="-z-20 object-cover object-center"
        priority
      />
      <div aria-hidden className="absolute inset-0 -z-10 bg-(--glass-scrim)" />
      <div className="auth-glass w-full max-w-md p-6 sm:p-10">
        <h1 className="font-(family-name:--font-rajdhani) text-4xl font-bold uppercase leading-none tracking-tight text-(--glass-fg) sm:text-5xl">
          {title}
        </h1>
        <p className="mt-3 text-(--glass-muted)">{intro}</p>
        <div className="mt-8">{children}</div>
      </div>
    </div>
  );
}
