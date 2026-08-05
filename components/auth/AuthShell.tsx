import Image from "next/image";
import type { ReactNode } from "react";

// Image panel on large screens, form on its own on mobile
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
    <div className="grid min-h-[calc(100dvh-4rem)] lg:grid-cols-2 xl:min-h-[calc(100dvh-88px)]">
      <div className="relative hidden bg-(--band) lg:block">
        <Image
          src="/signup-bg.png"
          alt=""
          fill
          sizes="50vw"
          className="object-cover object-center"
          priority
        />
      </div>
      <div className="flex items-center justify-center px-6 py-12 sm:px-8">
        <div className="w-full max-w-md">
          <h1 className="font-(family-name:--font-rajdhani) text-4xl font-bold uppercase leading-none tracking-tight sm:text-5xl">
            {title}
          </h1>
          <p className="mt-3 text-(--muted)">{intro}</p>
          <div className="mt-8">{children}</div>
        </div>
      </div>
    </div>
  );
}
