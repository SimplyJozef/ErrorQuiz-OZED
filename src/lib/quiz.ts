import { ERROR_TYPES } from "./errorTypes.ts";
import { parsePythonError } from "./parser.ts";

export type Highlight = { line: number; start: number; end: number };

export type Question = {
  key: "line" | "type" | "meaning" | "token" | "cause" | "fix";
  prompt: string;
  options: string[];
  correct: string;
  hints: [string, string];
  explanation: string;
  highlight: Highlight;
};

export type Quiz = {
  lines: string[];
  errorType: string;
  errorAt: number;
  questions: Question[];
};

const PY_KEYWORDS = new Set([
  "False", "None", "True", "and", "as", "assert", "async", "await", "break", "class",
  "continue", "def", "del", "elif", "else", "except", "finally", "for", "from", "global",
  "if", "import", "in", "is", "lambda", "nonlocal", "not", "or", "pass", "raise",
  "return", "try", "while", "with", "yield",
]);

export function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function pickOthers(pool: string[], exclude: string, n: number): string[] {
  return shuffle(pool.filter((x) => x !== exclude)).slice(0, n);
}

export function mark(lines: string[], line: number, text: string, from = 0): Highlight {
  const start = lines[line].indexOf(text, from);
  return { line, start, end: start + text.length };
}

export function buildQuiz(input: string): Quiz | null {
  const err = parsePythonError(input);
  if (!err) return null;

  const { lines, errorType, message, frames } = err;
  const errorAt = lines.length - 1;
  const typeEnd = lines[errorAt].indexOf(errorType) + errorType.length;
  const origin = frames.at(-1);
  const info = ERROR_TYPES[errorType];
  const allTypes = Object.keys(ERROR_TYPES);
  const questions: Question[] = [];

  if (origin) {
    const correct = String(origin.line);
    const others = new Set(frames.map((f) => String(f.line)));
    for (const d of [1, -1, 2, 3, -2]) {
      if (origin.line + d > 0) others.add(String(origin.line + d));
    }
    others.delete(correct);
    const nested = frames.length > 1;

    questions.push({
      key: "line",
      prompt: "Na ktorom riadku tvojho kódu chyba nastala?",
      options: shuffle([correct, ...[...others].slice(0, 3)]),
      correct,
      hints: [
        "Hľadaj v hláške riadky začínajúce na File \"…\", line …",
        nested
          ? "Traceback sa číta zdola nahor – posledný File-riadok je miesto, kde chyba vznikla."
          : `Číslo riadku je hneď za „line“ v riadku File "${origin.file}".`,
      ],
      explanation: nested
        ? `Posledný záznam File "${origin.file}", line ${origin.line} ukazuje miesto chyby. Vyššie záznamy sú volania, ktoré k nemu viedli.`
        : `Riadok File "${origin.file}", line ${origin.line} hovorí, kde chyba nastala.`,
      highlight: mark(lines, origin.at, `line ${origin.line}`),
    });
  }

  questions.push({
    key: "type",
    prompt: "O aký typ chyby ide?",
    options: shuffle([errorType, ...pickOthers(allTypes, errorType, 3)]),
    correct: errorType,
    hints: [
      "Typ chyby je napísaný v hláške – zvyčajne úplne dole.",
      "Je to slovo pred dvojbodkou na poslednom riadku hlášky.",
    ],
    explanation: `Posledný riadok začína „${errorType}“ – to je typ chyby${message ? ", za dvojbodkou nasleduje jej popis" : ""}.`,
    highlight: mark(lines, errorAt, errorType),
  });

  if (info) {
    questions.push({
      key: "meaning",
      prompt: `Čo znamená ${errorType}?`,
      options: shuffle([info.meaning, ...pickOthers(allTypes, errorType, 3).map((t) => ERROR_TYPES[t].meaning)]),
      correct: info.meaning,
      hints: info.hints,
      explanation: `${errorType}: ${info.meaning}`,
      highlight: message ? mark(lines, errorAt, message, typeEnd) : mark(lines, errorAt, errorType),
    });
  }

  if (origin?.code) {
    const words = [...new Set(origin.code.match(/[A-Za-z_]\w*/g))].filter((w) => !PY_KEYWORDS.has(w));
    const quoted = [...message.matchAll(/['"]([^'"]+)['"]/g)].map((m) => m[1]);
    const token = quoted.find((q) => words.includes(q));
    const others = words.filter((w) => w !== token);

    if (token && others.length > 0) {
      const codeAt = origin.at + 1;
      const start = lines[codeAt].search(new RegExp(`\\b${token}\\b`));
      questions.push({
        key: "token",
        prompt: `Ktorá časť riadku „${origin.code}“ chybu spôsobila?`,
        options: shuffle([token, ...shuffle(others).slice(0, 3)]),
        correct: token,
        hints: [
          "Popis za dvojbodkou často priamo menuje problémovú vec.",
          `Pozri, čo je v hláške v úvodzovkách: „${message}“.`,
        ],
        explanation: `Hláška „${message}“ menuje „${token}“ – práve to je na riadku ${origin.line} problém.`,
        highlight: { line: codeAt, start, end: start + token.length },
      });
    }
  }

  return { lines, errorType, errorAt, questions };
}

export const SAMPLES: { label: string; text: string }[] = [
  {
    label: "NameError",
    text: `Traceback (most recent call last):
  File "main.py", line 7, in <module>
    print(vysledok)
NameError: name 'vysledok' is not defined`,
  },
  {
    label: "TypeError vo funkcii",
    text: `Traceback (most recent call last):
  File "main.py", line 10, in <module>
    pozdrav("Jano", 20)
  File "main.py", line 4, in pozdrav
    return "Ahoj " + meno + ", máš " + vek + " rokov"
TypeError: can only concatenate str (not "int") to str`,
  },
  {
    label: "SyntaxError",
    text: `  File "main.py", line 3
    print("Ahoj"
         ^
SyntaxError: '(' was never closed`,
  },
  {
    label: "KeyError",
    text: `Traceback (most recent call last):
  File "main.py", line 5, in <module>
    print(student["vek"])
KeyError: 'vek'`,
  },
];
