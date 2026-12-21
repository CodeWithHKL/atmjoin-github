"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import { RevealHeading } from "./RevealHeading";

const INTERVAL_MS = 5000;

// Photos saved in /public/hero (all public-domain or CC0 from Wikimedia Commons)
const SLIDES = [
  {
    src: "/hero/frontline-un.jpg",
    alt: "Malaysian peacekeeping soldiers marching in formation",
    title: "Be the nation's\nfrontline",
    text: "Stand where it matters most. Join the Malaysian Armed Forces and become part of the force that keeps the nation safe, on land, at sea and in the air.",
    cta: "Start Your Journey",
    href: "/careers/intakes",
  },
  {
    src: "/hero/army-radio.jpg",
    alt: "Malaysian Army soldier in camouflage face paint speaking on a radio",
    title: "Lead with courage",
    text: "Step up as a commissioned officer. Train with the best, take on responsibility early, and build a career that serves the nation with purpose.",
    cta: "Explore Army Officer",
    href: "/careers/tracks#officer",
  },
  {
    src: "/hero/navy.jpg",
    alt: "Royal Malaysian Navy sailors aboard a ship",
    title: "Command the seas",
    text: "Guard Malaysia's waters aboard modern ships. From the bridge to the engine room, the Navy trains you for roles you won't find anywhere else.",
    cta: "Explore Navy Careers",
    href: "/branches/navy",
  },
  {
    src: "/hero/airforce.jpg",
    alt: "Royal Malaysian Air Force helicopter above misty hills",
    title: "Take to the skies",
    text: "Fly, maintain and support the aircraft that protect our airspace and answer the call in times of crisis, from pilots to ground engineers.",
    cta: "Explore Air Force",
    href: "/branches/air-force",
  },
  {
    src: "/hero/army-artillery.jpg",
    alt: "Malaysian Army artillery crew in the field",
    title: "Stand with your team",
    text: "Serve alongside people who have your back. Join the Army as enlisted personnel and gain skills, discipline and brotherhood for life.",
    cta: "Explore Enlistment",
    href: "/careers/tracks#enlistment",
  },
  {
    src: "/hero/su30mkm.jpg",
    alt: "Royal Malaysian Air Force Su-30MKM fighter refuelling in flight above the clouds",
    title: "Work with cutting edge technology",
    text: "Work on advanced aircraft like the Su-30MKM, the multirole fighter at the heart of Malaysia's air power. Bring your engineering or technical skills to the teams that keep our skies protected.",
    cta: "Become a Specialist",
    href: "/careers/tracks#specialist",
  },
  {
    src: "/hero/benefits.jpg",
    alt: "Malaysian Army personnel attending a medical training class",
    title: "A career that looks after you",
    text: "Learn new skills, gain professional qualifications and be supported with healthcare and benefits for you and your family. Serving the nation also builds your future.",
    cta: "See Benefits",
    href: "/life-in-atm/benefits",
  },
  {
    src: "/hero/army-jungle.jpg",
    alt: "Malaysian Army soldiers sharing jungle training with international partners",
    title: "Train alongside the world",
    text: "Take part in joint exercises with partner nations, share skills and build friendships that reach far beyond Malaysia's borders.",
    cta: "Explore Life in ATM",
    href: "/life-in-atm",
  },
];

const ctrl =
  "flex h-11 w-11 items-center justify-center border border-(--on-dark)/30 bg-(--on-light)/40 text-(--on-dark) transition-colors hover:border-(--accent) hover:bg-(--accent) hover:text-(--on-light)";

export function HeroCarousel() {
  const [index, setIndex] = useState(0);
  const [userPaused, setUserPaused] = useState(false);
  // Autoplay always starts; the pause button is the control. Reduced-motion users only lose the zoom (see the image class).
  const playing = !userPaused;

  const go = (i: number) => setIndex((i + SLIDES.length) % SLIDES.length);

  // Keyed on index, so any manual change restarts the countdown
  useEffect(() => {
    if (!playing) return;
    const t = setTimeout(() => setIndex((i) => (i + 1) % SLIDES.length), INTERVAL_MS);
    return () => clearTimeout(t);
  }, [index, playing]);

  return (
    <section
      aria-roledescription="carousel"
      aria-label="Featured"
      className="relative isolate flex min-h-[calc(100svh-4rem)] items-center overflow-hidden bg-(--on-light) text-(--on-dark) xl:min-h-[calc(100svh-88px)]"
    >
      {SLIDES.map((s, i) => (
        <div
          key={s.src}
          role="group"
          aria-roledescription="slide"
          aria-label={`${i + 1} of ${SLIDES.length}`}
          aria-hidden={i !== index}
          className={`absolute inset-0 -z-20 transition-opacity duration-1000 ease-in-out ${i === index ? "opacity-100" : "opacity-0"}`}
        >
          <Image
            src={s.src}
            alt={s.alt}
            fill
            priority={i === 0}
            sizes="100vw"
            className={`object-cover transition-transform duration-[6000ms] ease-out motion-reduce:transition-none ${i === index ? "scale-105 motion-reduce:scale-100" : "scale-100"}`}
          />
        </div>
      ))}

      {/* Dark, moody overlay: even dim everywhere, heavier on the left where the text sits */}
      <div className="absolute inset-0 -z-10 bg-(--on-light)/55" />
      <div className="absolute inset-0 -z-10 bg-gradient-to-r from-(--on-light)/80 via-(--on-light)/40 to-transparent" />
      <div className="absolute inset-x-0 bottom-0 -z-10 h-1/3 bg-gradient-to-t from-(--on-light)/70 to-transparent" />

      <div className="mx-auto w-full max-w-7xl px-6 py-24 sm:px-8 lg:px-12">
        <Image
          src="/ATM_Logo.png"
          alt="Angkatan Tentera Malaysia emblem"
          width={250}
          height={257}
          priority
          className="mb-6 h-20 w-auto drop-shadow-[0_2px_8px_var(--shadow-logo)] sm:h-24 lg:mb-8 lg:h-28"
        />
        {/* All slides' text stacked in one grid cell so the height never jumps; only the active one is visible and focusable */}
        <div className="grid max-w-4xl">
          {SLIDES.map((s, i) => (
            <div
              key={s.src}
              inert={i !== index}
              aria-hidden={i !== index}
              className={`col-start-1 row-start-1 transition-all duration-700 ease-out ${i === index ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-3 opacity-0"}`}
            >
              {i === 0 ? (
                <RevealHeading
                  as="h1"
                  className="whitespace-pre-line font-(family-name:--font-rajdhani) text-5xl font-bold uppercase leading-[0.95] tracking-tight sm:text-6xl lg:text-7xl xl:text-8xl"
                  text={s.title}
                />
              ) : (
                <h2 className="whitespace-pre-line font-(family-name:--font-rajdhani) text-5xl font-bold uppercase leading-[0.95] tracking-tight sm:text-6xl lg:text-7xl xl:text-8xl">
                  {s.title}
                </h2>
              )}
              <p className="mt-6 max-w-xl text-base leading-relaxed text-(--on-dark)/80 sm:text-lg">
                {s.text}
              </p>
              <Link
                href={s.href}
                className="group mt-10 inline-flex items-center gap-3 bg-(--accent) px-6 py-4 font-(family-name:--font-rajdhani) text-sm font-bold uppercase tracking-wider text-(--on-light) transition-[filter] hover:brightness-110 sm:px-8 sm:text-base"
              >
                {s.cta}
                <ArrowRight
                  size={20}
                  className="transition-transform group-hover:translate-x-1"
                  aria-hidden
                />
              </Link>
            </div>
          ))}
        </div>
      </div>

      <div className="absolute inset-x-0 bottom-0 mx-auto flex max-w-7xl items-center justify-end gap-3 px-6 pb-6 sm:px-8 sm:pb-8 lg:px-12">
        <div className="flex items-center gap-2" role="group" aria-label="Choose slide">
          {SLIDES.map((s, i) => (
            <button
              key={s.src}
              type="button"
              onClick={() => go(i)}
              aria-label={`Go to slide ${i + 1}`}
              aria-current={i === index}
              className="group flex h-11 items-center px-1"
            >
              <span
                className={`block h-2.5 transition-all duration-300 ${i === index ? "w-8 bg-(--accent)" : "w-2.5 bg-(--on-dark)/50 group-hover:bg-(--on-dark)"}`}
              />
            </button>
          ))}
        </div>
        <button
          type="button"
          className={ctrl}
          onClick={() => setUserPaused((p) => !p)}
          aria-label={playing ? "Pause slideshow" : "Play slideshow"}
        >
          {playing ? <Pause size={18} aria-hidden /> : <Play size={18} aria-hidden />}
        </button>
        <button
          type="button"
          className={ctrl}
          onClick={() => go(index - 1)}
          aria-label="Previous slide"
        >
          <ChevronLeft size={22} aria-hidden />
        </button>
        <button
          type="button"
          className={ctrl}
          onClick={() => go(index + 1)}
          aria-label="Next slide"
        >
          <ChevronRight size={22} aria-hidden />
        </button>
      </div>

      {/* Announces slide changes only when the user is stepping manually */}
      <div className="sr-only" aria-live={playing ? "off" : "polite"}>
        {`${SLIDES[index].title}. ${SLIDES[index].alt}`}
      </div>
    </section>
  );
}
