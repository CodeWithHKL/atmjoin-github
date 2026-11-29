"use client";

const LENGTH = 6;
const SLOTS = Array.from({ length: LENGTH }, (_, position) => `slot-${position}`);

/**
 * Six boxes for a six-digit number. Underneath is one real input that covers the boxes, so screen
 * readers announce a single labelled field, pasting the whole number works, and backspace and the
 * phone's number pad behave as usual. Only digits are kept.
 */
export function PinInput({
  id,
  value,
  onChange,
  describedBy,
  autoFocus = false,
}: {
  id: string;
  value: string;
  onChange: (digits: string) => void;
  describedBy?: string;
  autoFocus?: boolean;
}) {
  return (
    // focus-within: the next box to fill is outlined only while the field has focus (the visible focus indicator)
    <div className="group relative mx-auto w-fit">
      <div aria-hidden="true" className="flex gap-2">
        {SLOTS.map((slot, position) => {
          const active = position === Math.min(value.length, LENGTH - 1);
          return (
            <span
              key={slot}
              className={`flex h-12 w-9 items-center justify-center rounded-md border-2 bg-(--bg) font-mono text-2xl font-bold transition-colors sm:h-14 sm:w-12 ${
                position === LENGTH / 2 ? "ml-3" : ""
              } ${
                active
                  ? "border-(--line) group-focus-within:border-(--fg) group-focus-within:ring-2 group-focus-within:ring-(--accent)"
                  : "border-(--line)"
              }`}
            >
              {value[position] ?? ""}
            </span>
          );
        })}
      </div>
      <input
        id={id}
        autoFocus={autoFocus}
        autoComplete="off"
        inputMode="numeric"
        pattern="[0-9]*"
        value={value}
        onChange={(event) => onChange(event.target.value.replace(/\D/g, "").slice(0, LENGTH))}
        aria-describedby={describedBy}
        // Transparent text and caret: the boxes above show what was typed
        className="pin-input absolute inset-0 h-full w-full cursor-text bg-transparent text-transparent caret-transparent selection:bg-transparent"
      />
    </div>
  );
}
