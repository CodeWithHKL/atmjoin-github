"use client";

import { useEffect, useImperativeHandle, useRef, type Ref } from "react";

type RevealHeadingProps = {
  as?: "h1" | "h2";
  className?: string;
  text: string;
  // For callers that move focus to the heading (the Find Your Fit quiz)
  ref?: Ref<HTMLHeadingElement>;
  tabIndex?: number;
};

// Timings copied from the airforce.com helper: each letter blanks, turns into a block in the
// text colour at a random time, then the letter appears a little later.
const BLOCK_MIN_S = 0.5;
const BLOCK_SPREAD_S = 1 / 3;
const CLEAR_MAX_DELAY_S = 0.2;

// Remembered per heading text for the browser session, so a reload or a return to the page
// shows the text straight away. Storage can be blocked, in which case it just plays again.
const seenKey = (text: string) => `reveal-seen:${text}`;
const hasSeen = (text: string) => {
  try {
    return window.sessionStorage.getItem(seenKey(text)) === "1";
  } catch {
    return false;
  }
};
const markSeen = (text: string) => {
  try {
    window.sessionStorage.setItem(seenKey(text), "1");
  } catch {
    // Not remembering is harmless.
  }
};

const randomBetween = (min: number, max: number) => min + Math.random() * (max - min);

export function RevealHeading({ as: Tag = "h2", className, text, ref, tabIndex }: RevealHeadingProps) {
  const headingRef = useRef<HTMLHeadingElement>(null);
  // The heading is mounted whenever a caller can reach the handle
  useImperativeHandle(ref, () => headingRef.current as HTMLHeadingElement, []);

  useEffect(() => {
    const heading = headingRef.current;
    if (!heading) return;

    if (hasSeen(text)) {
      heading.dataset.reveal = "done";
      return;
    }

    // Plays even with reduced motion on (owner's choice, as with the navbar slide).
    let frame = 0;
    const play = () => {
      markSeen(text);
      const letters = Array.from(heading.querySelectorAll<HTMLElement>("[data-letter]"));
      const startedAt = performance.now();
      // Read the colour before blanking: the letters are transparent while the boxes show, so
      // "currentColor" would resolve to transparent and the boxes would be invisible.
      const blockColor = getComputedStyle(heading).color;
      const schedule = letters.map(() => {
        const blockAt = randomBetween(BLOCK_MIN_S, BLOCK_MIN_S + BLOCK_SPREAD_S);
        return { blockAt, clearAt: blockAt + randomBetween(0, CLEAR_MAX_DELAY_S), cleared: false };
      });

      // Blank every letter in the same frame that the heading becomes visible.
      for (const letter of letters) letter.style.color = "transparent";
      heading.dataset.reveal = "running";

      const tick = (now: number) => {
        const elapsed = (now - startedAt) / 1000;
        let remaining = 0;
        letters.forEach((letter, position) => {
          const step = schedule[position];
          if (step.cleared) return;
          if (elapsed >= step.clearAt) {
            letter.style.color = "";
            letter.style.backgroundColor = "";
            step.cleared = true;
            return;
          }
          remaining += 1;
          if (elapsed >= step.blockAt) letter.style.backgroundColor = blockColor;
        });
        if (remaining > 0) frame = requestAnimationFrame(tick);
        else heading.dataset.reveal = "done";
      };
      frame = requestAnimationFrame(tick);
    };

    // Play once, the first time the heading is on screen.
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        observer.disconnect();
        play();
      },
      { threshold: 0.3 },
    );
    observer.observe(heading);

    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [text]);

  // Words stay unbreakable so lines wrap between words only; a newline in the text is kept as a
  // line break. The spans are hidden from screen readers; the sr-only copy carries the real text.
  const tokens = text.split(/([ \n])/).map((token, tokenPosition, allTokens) => ({
    token,
    // Character offset of the token in the text: a stable key that is not an array index.
    start: allTokens.slice(0, tokenPosition).join("").length,
  }));

  return (
    <Tag ref={headingRef} data-reveal="pending" className={className} tabIndex={tabIndex}>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">
        {tokens.map(({ token, start }) => {
          if (token === "\n") return <br key={start} />;
          if (token === " ") return " ";
          return (
            <span key={start} className="inline-block whitespace-nowrap">
              {Array.from(token).map((letter, letterPosition) => (
                <span key={start + letterPosition} data-letter className="inline-block">
                  {letter}
                </span>
              ))}
            </span>
          );
        })}
      </span>
    </Tag>
  );
}
