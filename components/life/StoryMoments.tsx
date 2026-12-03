// The hardest and the best moment side by side, so the contrast reads at a glance
export function StoryMoments({ hardest, best }: { hardest: string; best: string }) {
  const cardClass = "border border-(--line) p-5 sm:p-6";
  const titleClass =
    "font-(family-name:--font-rajdhani) text-2xl font-bold uppercase tracking-tight text-(--fg)";
  return (
    <div className="mt-4 grid gap-4 md:grid-cols-2">
      <div className={cardClass}>
        <h3 className={titleClass}>The hardest moment</h3>
        <p className="mt-3">{hardest}</p>
      </div>
      <div className={`${cardClass} border-t-4 border-t-(--accent)`}>
        <h3 className={titleClass}>The best moment</h3>
        <p className="mt-3">{best}</p>
      </div>
    </div>
  );
}
