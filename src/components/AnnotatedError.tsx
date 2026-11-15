import type { Highlight } from "@/lib/examples";

/** Zobrazí hlášku a zvýrazní časti, na ktoré sa už kvíz pýtal. */
export function AnnotatedError({
  text,
  errorType,
  highlights,
}: {
  text: string;
  errorType: string;
  highlights: Highlight[];
}) {
  const lines = text.split("\n");
  const errorIdx = lines.length - 1;

  function renderLine(line: string, i: number) {
    const h = highlights.find((x) => x.line === i && line.includes(x.text));
    if (!h) return line === "" ? " " : line;
    const at = line.indexOf(h.text);
    return [
      line.slice(0, at),
      <mark key="m" className="rounded bg-accent/25 px-0.5 text-code-fg ring-1 ring-accent/60">
        {h.text}
      </mark>,
      line.slice(at + h.text.length),
    ];
  }

  return (
    <div className="overflow-hidden rounded-xl border border-line bg-code">
      <div className="flex items-center justify-between border-b border-white/10 px-4 py-2 font-mono text-xs text-code-fg/60">
        <span>tvoja hláška</span>
        <span>{errorType}</span>
      </div>
      <pre className="overflow-x-auto p-4 font-mono text-sm leading-relaxed text-code-fg">
        {lines.map((l, i) => (
          <div key={i} className={i === errorIdx ? "text-[#ff9b8a]" : undefined}>
            {renderLine(l, i)}
          </div>
        ))}
      </pre>
    </div>
  );
}
