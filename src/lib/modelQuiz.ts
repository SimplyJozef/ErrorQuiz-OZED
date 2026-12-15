import { parsePythonError } from "./parser.ts";
import { mark, shuffle, type Highlight, type Question, type Quiz } from "./quiz.ts";

export type Extracted = {
  language: string;
  errorType: string;
  message: string;
  file: string;
  line: number;
  code: string;
  token: string;
  meaning: string;
  wrongMeanings: string[];
  cause: string;
  wrongCauses: string[];
  fix: string;
  wrongFixes: string[];
};

const text = { type: "string" };
const list = { type: "array", items: { type: "string" } };

export const EXTRACTED_SCHEMA = {
  type: "object",
  properties: {
    language: text,
    errorType: text,
    message: text,
    file: text,
    line: { type: "integer" },
    code: text,
    token: text,
    meaning: text,
    wrongMeanings: list,
    cause: text,
    wrongCauses: list,
    fix: text,
    wrongFixes: list,
  },
  required: [
    "language", "errorType", "message", "file", "line", "code", "token",
    "meaning", "wrongMeanings", "cause", "wrongCauses", "fix", "wrongFixes",
  ],
  additionalProperties: false,
};

export function parseExtracted(value: unknown): Extracted | null {
  if (typeof value !== "object" || value === null) return null;
  const v = value as Record<string, unknown>;
  const str = (k: string) => {
    const s = v[k];
    return typeof s === "string" ? s.trim() : "";
  };
  const strs = (k: string) => {
    const a = v[k];
    if (!Array.isArray(a)) return [];
    return a.filter((x): x is string => typeof x === "string").map((x) => x.trim()).filter(Boolean);
  };
  const result = {
    language: str("language"),
    errorType: str("errorType"),
    message: str("message"),
    file: str("file"),
    line: Number.isInteger(v.line) ? (v.line as number) : 0,
    code: str("code"),
    token: str("token"),
    meaning: str("meaning"),
    wrongMeanings: strs("wrongMeanings"),
    cause: str("cause"),
    wrongCauses: strs("wrongCauses"),
    fix: str("fix"),
    wrongFixes: strs("wrongFixes"),
  };
  return result.errorType ? result : null;
}

const KEYWORDS = new Set([
  "if", "else", "for", "while", "return", "new", "const", "let", "var", "this", "null",
  "true", "false", "int", "void", "public", "static", "class", "def", "in", "not", "and", "or",
]);

const BROKEN = /\p{L}:(?![\\/])/u;

function escape(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function choice(
  key: Question["key"],
  prompt: string,
  correct: string,
  wrong: string[],
  hints: [string, string],
  explanation: string,
  highlight: Highlight,
): Question | null {
  const others = shuffle([...new Set(wrong)].filter((w) => w !== correct && !BROKEN.test(w))).slice(0, 3);
  if (!correct || others.length < 2) return null;
  return { key, prompt, options: shuffle([correct, ...others]), correct, hints, explanation, highlight };
}

export function buildModelQuiz(input: string, extracted: Extracted): Quiz | null {
  const origin = parsePythonError(input)?.frames.at(-1);
  const x = origin ? { ...extracted, file: origin.file, line: origin.line } : extracted;
  const lines = input.replace(/\r\n?/g, "\n").split("\n").map((l) => l.trimEnd());
  while (lines.length && !lines[0].trim()) lines.shift();
  while (lines.length && !lines[lines.length - 1].trim()) lines.pop();

  const errorAt = lines.findLastIndex((l) => l.includes(x.errorType));
  if (errorAt === -1) return null;

  const typeEnd = lines[errorAt].indexOf(x.errorType) + x.errorType.length;
  const message = x.message && lines[errorAt].includes(x.message, typeEnd) ? x.message : "";
  const messageMark = message ? mark(lines, errorAt, message, typeEnd) : mark(lines, errorAt, x.errorType);
  const questions: (Question | null)[] = [];

  const lineRe = new RegExp(`(?<!\\d)${x.line}(?!\\d)`);
  const after = (l: string) => l.slice(l.indexOf(x.file));
  const lineAt = x.file && x.line > 0
    ? lines.findIndex((l) => l.includes(x.file) && after(l).search(lineRe) >= 0)
    : -1;

  if (lineAt >= 0) {
    const correct = String(x.line);
    const start = lines[lineAt].indexOf(x.file) + after(lines[lineAt]).search(lineRe);
    const near = [1, -1, 2, 3, -2].map((d) => x.line + d).filter((n) => n > 0).map(String);
    questions.push({
      key: "line",
      prompt: "Na ktorom riadku tvojho kódu chyba nastala?",
      options: shuffle([correct, ...near.slice(0, 3)]),
      correct,
      hints: [
        "Hľadaj v hlásení názov súboru s tvojím kódom a číslo hneď pri ňom.",
        `Pozri riadok, v ktorom je „${x.file}“.`,
      ],
      explanation: `Pri súbore „${x.file}“ je číslo ${correct} – na tomto riadku chyba nastala.`,
      highlight: { line: lineAt, start, end: start + correct.length },
    });
  }

  questions.push(choice(
    "meaning",
    `Čo znamená ${x.errorType}?`,
    x.meaning,
    x.wrongMeanings,
    ["Prečítaj si popis chyby za jej typom.", "Popis hovorí, čo program nevedel urobiť."],
    `${x.errorType}: ${x.meaning}`,
    messageMark,
  ));

  const codeAt = x.code ? lines.findIndex((l) => l.includes(x.code)) : -1;
  const codeStart = codeAt >= 0 ? lines[codeAt].indexOf(x.code) : -1;
  const tokenRe = new RegExp(`(?<![\\w$])${escape(x.token)}(?![\\w$])`);
  if (codeAt >= 0 && x.token && message.includes(x.token) && tokenRe.test(x.code)) {
    const words = [...new Set(x.code.match(/[A-Za-z_$][\w$]*/g))]
      .filter((w) => w !== x.token && !KEYWORDS.has(w));
    if (words.length) {
      const start = codeStart + x.code.search(tokenRe);
      questions.push({
        key: "token",
        prompt: `Ktorá časť riadku „${x.code}“ chybu spôsobila?`,
        options: shuffle([x.token, ...shuffle(words).slice(0, 3)]),
        correct: x.token,
        hints: [
          "Popis chyby často priamo menuje problémovú vec.",
          `Prečítaj si popis: „${message}“.`,
        ],
        explanation: `Popis „${message}“ menuje „${x.token}“ – práve to je v riadku problém.`,
        highlight: { line: codeAt, start, end: start + x.token.length },
      });
    }
  }

  questions.push(choice(
    "cause",
    "Prečo chyba v tomto kóde nastala?",
    x.cause,
    x.wrongCauses,
    [
      "Spoj si popis chyby s tým, čo robí riadok, na ktorom nastala.",
      message ? `Popis hovorí: „${message}“. Čo z toho platí pre tvoj kód?` : "Pozri, s akými hodnotami riadok pracuje.",
    ],
    x.cause,
    messageMark,
  ));

  questions.push(choice(
    "fix",
    "Ako chybu opravíš?",
    x.fix,
    x.wrongFixes,
    [
      "Dobrá oprava odstráni príčinu chyby, nielen ju skryje.",
      "Spomeň si, prečo chyba nastala – oprava musí zmeniť práve to.",
    ],
    x.fix,
    codeAt >= 0 ? { line: codeAt, start: codeStart, end: codeStart + x.code.length } : messageMark,
  ));

  const valid = questions.filter((q): q is Question => q !== null);
  if (!valid.length) return null;
  return { lines, errorType: x.errorType, errorAt, questions: valid };
}

export const MODEL_SAMPLES: { label: string; text: string }[] = [
  {
    label: "JavaScript",
    text: `/home/jano/kviz/index.js:4
  console.log(user.name.toUpperCase());
                        ^

TypeError: Cannot read properties of undefined (reading 'toUpperCase')
    at Object.<anonymous> (/home/jano/kviz/index.js:4:25)
    at Module._compile (node:internal/modules/cjs/loader:1554:14)`,
  },
  {
    label: "Java",
    text: `Exception in thread "main" java.lang.ArrayIndexOutOfBoundsException: Index 5 out of bounds for length 3
	at Main.vypis(Main.java:12)
	at Main.main(Main.java:6)`,
  },
  {
    label: "C#",
    text: `Unhandled exception. System.NullReferenceException: Object reference not set to an instance of an object.
   at Program.Main() in C:\\Projekty\\Kviz\\Program.cs:line 9`,
  },
];
