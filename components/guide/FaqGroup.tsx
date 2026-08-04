import { FaqItem } from "./FaqItem";
import type { FaqGroupData } from "./faq";

// A topic heading followed by its questions
export function FaqGroup({
  group: g,
  openAll = false,
}: {
  group: FaqGroupData;
  openAll?: boolean;
}) {
  return (
    <section id={g.id} className="scroll-mt-28 py-6 first:pt-0">
      <h2 className="font-(family-name:--font-rajdhani) text-3xl font-bold uppercase leading-none tracking-tight sm:text-4xl">
        {g.title}
      </h2>
      <ul className="mt-4 border-t border-(--line)">
        {g.items.map((f) => (
          <FaqItem key={f.id} faq={f} open={openAll} />
        ))}
      </ul>
    </section>
  );
}
