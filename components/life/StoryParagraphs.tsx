// A part of the story told in several paragraphs
export function StoryParagraphs({ paragraphs }: { paragraphs: readonly string[] }) {
  return (
    <div className="mt-4 space-y-4">
      {paragraphs.map((paragraph) => (
        <p key={paragraph}>{paragraph}</p>
      ))}
    </div>
  );
}
