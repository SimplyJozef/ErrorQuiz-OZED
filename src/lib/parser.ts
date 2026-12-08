export type Frame = {
  file: string;
  line: number;
  at: number;
  code?: string;
};

export type ParsedError = {
  lines: string[];
  errorType: string;
  message: string;
  frames: Frame[];
};

const FRAME = /^\s*File "(.+)", line (\d+)/;
const ERROR = /^([A-Za-z_][\w.]*(?:Error|Exception|Warning|Exit|Interrupt)|StopIteration)(?::\s*(.*))?$/;
const MARKERS = /^\s*[\^~]+\s*$/;

export function parsePythonError(input: string): ParsedError | null {
  const all = input.replace(/\r\n?/g, "\n").split("\n").map((l) => l.trimEnd());
  const errorAt = all.findLastIndex((l) => ERROR.test(l.trim()));
  if (errorAt === -1) return null;

  const lines = all.slice(0, errorAt + 1);
  const [, errorType, message = ""] = lines[errorAt].trim().match(ERROR)!;

  const frames: Frame[] = [];
  lines.forEach((l, i) => {
    const m = l.match(FRAME);
    if (!m) return;
    const next = lines[i + 1];
    const isCode = i + 1 < errorAt && next.trim() !== "" && !FRAME.test(next) && !MARKERS.test(next);
    frames.push({ file: m[1], line: Number(m[2]), at: i, code: isCode ? next.trim() : undefined });
  });

  return { lines, errorType, message, frames };
}
