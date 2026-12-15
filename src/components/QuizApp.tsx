"use client";

import { useState } from "react";
import { buildQuiz, SAMPLES, type Question, type Quiz } from "@/lib/quiz";
import { MODEL_SAMPLES } from "@/lib/modelQuiz";
import { AnnotatedError } from "./AnnotatedError";

type Mode = "python" | "local" | "claude";

const MODES = {
  python: {
    tab: "Python",
    label: "ErrorQuiz · Python",
    intro: "Vlož chybu, ktorú ti vyhodil Python. Namiesto hotovej odpovede dostaneš pár otázok, na ktoré nájdeš odpoveď priamo v hláške.",
    placeholder: 'Traceback (most recent call last):\n  File "main.py", line 3, in <module>\n    ...\nNameError: name \'x\' is not defined',
    samples: SAMPLES,
    footer: "Prototyp (proof of concept) · zatiaľ len chyby Pythonu, nič sa neukladá.",
  },
  local: {
    tab: "Iné jazyky · lokálny model",
    label: "ErrorQuiz · lokálny model",
    intro: "Vlož chybu z ľubovoľného jazyka. Hlásenie rozoberie jazykový model, ktorý beží na našom počítači, a z neho poskladáme otázky.",
    placeholder: "TypeError: Cannot read properties of undefined (reading 'name')\n    at main (/app/index.js:4:20)",
    samples: MODEL_SAMPLES,
    footer: "Prototyp · hlásenie rozoberá lokálny jazykový model, ktorý sa môže pomýliť. Nič sa neukladá.",
  },
  claude: {
    tab: "Iné jazyky · Claude API",
    label: "ErrorQuiz · Claude API",
    intro: "Rovnaký kvíz ako s lokálnym modelom, len hlásenie rozoberie model Claude cez API. Zvládne naraz celú triedu.",
    placeholder: "TypeError: Cannot read properties of undefined (reading 'name')\n    at main (/app/index.js:4:20)",
    samples: MODEL_SAMPLES,
    footer: "Prototyp · hlásenie rozoberá jazykový model Claude, ktorý sa môže pomýliť. Nič sa neukladá.",
  },
};

const PY_NOT_FOUND = "V texte sme nenašli chybové hlásenie Pythonu. Skopíruj celý výpis až po posledný riadok s typom chyby (napr. NameError: …).";

type QState = {
  attempts: number;
  hintLevel: number; // 0 = bez hintu, 1–2 = hinty
  wrong: string[];
  status: "open" | "correct" | "revealed" | "skipped";
};

type Phase = "input" | "quiz" | "finish" | "done";

const freshState = (): QState => ({ attempts: 0, hintLevel: 0, wrong: [], status: "open" });

export function QuizApp() {
  const [phase, setPhase] = useState<Phase>("input");
  const [mode, setMode] = useState<Mode>("python");
  const [raw, setRaw] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [quiz, setQuiz] = useState<Quiz | null>(null);
  const [states, setStates] = useState<QState[]>([]);
  const [current, setCurrent] = useState(0);
  const [solved, setSolved] = useState<boolean | null>(null);

  const questions = quiz?.questions ?? [];
  const highlights = questions.filter((_, i) => states[i]?.status !== "open").map((q) => q.highlight);

  async function start() {
    setError(null);
    if (mode === "python") {
      const q = buildQuiz(raw);
      if (q) open(q);
      else setError(PY_NOT_FOUND);
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/quiz", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: raw, provider: mode }),
      });
      const data = await res.json();
      if (res.ok) open(data);
      else setError(data.error);
    } catch {
      setError("Nepodarilo sa spojiť so serverom.");
    } finally {
      setLoading(false);
    }
  }

  function open(q: Quiz) {
    setQuiz(q);
    setStates(q.questions.map(freshState));
    setCurrent(0);
    setSolved(null);
    setPhase("quiz");
  }

  function update(i: number, patch: Partial<QState>) {
    setStates((prev) => prev.map((s, j) => (j === i ? { ...s, ...patch } : s)));
  }

  function answer(option: string) {
    const q = questions[current];
    const s = states[current];
    if (s.status !== "open" || s.wrong.includes(option)) return;
    const attempts = s.attempts + 1;
    update(current, option === q.correct
      ? { attempts, status: "correct" }
      : { attempts, wrong: [...s.wrong, option] });
  }

  function next() {
    if (current + 1 < questions.length) setCurrent(current + 1);
    else setPhase("finish");
  }

  function finish(value: boolean | null) {
    setSolved(value);
    setPhase("done");
  }

  function reset() {
    setPhase("input");
    setRaw("");
    setQuiz(null);
    setStates([]);
    setError(null);
  }

  function switchMode(m: Mode) {
    reset();
    setMode(m);
  }

  const m = MODES[mode];

  const firstTry = states.filter((s) => s.status === "correct" && s.attempts === 1 && s.hintLevel === 0).length;

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-10 sm:py-14">
      <nav className="mb-8 flex flex-col gap-1 rounded-lg sm:flex-row border border-line bg-card p-1 text-sm" aria-label="Režim">
        {(Object.keys(MODES) as Mode[]).map((key) => (
          <button
            key={key}
            onClick={() => switchMode(key)}
            disabled={loading}
            aria-current={mode === key ? "page" : undefined}
            className={[
              "flex-1 rounded-md px-3 py-2 transition disabled:cursor-not-allowed",
              mode === key ? "bg-accent font-medium text-accent-fg" : "text-muted hover:text-fg",
            ].join(" ")}
          >
            {MODES[key].tab}
          </button>
        ))}
      </nav>

      <header className="mb-10">
        <p className="font-mono text-xs uppercase tracking-[0.2em] text-accent">{m.label}</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">
          Nauč sa čítať chybové hlásenia
        </h1>
        <p className="mt-3 max-w-xl text-muted">{m.intro}</p>
      </header>

      {phase === "input" && (
        <section className="space-y-4">
          <label htmlFor="err" className="block text-sm font-medium">Chybové hlásenie</label>
          <textarea
            id="err"
            value={raw}
            onChange={(e) => { setRaw(e.target.value); setError(null); }}
            placeholder={m.placeholder}
            spellCheck={false}
            className="h-56 w-full resize-y rounded-lg border border-line bg-code p-4 font-mono text-sm text-code-fg outline-none placeholder:text-code-fg/35 focus:border-accent"
          />
          {error && (
            <p role="alert" className="rounded-md border border-bad/40 bg-bad/10 px-3 py-2 text-sm">
              {error}
            </p>
          )}
          <div className="flex flex-wrap items-center gap-3">
            <button
              onClick={start}
              disabled={!raw.trim() || loading}
              className="rounded-lg bg-accent px-5 py-2.5 font-medium text-accent-fg transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
            >
              {loading ? "Model číta hlásenie…" : "Vytvoriť kvíz"}
            </button>
            <span className="text-sm text-muted">alebo skús príklad:</span>
            {m.samples.map((s) => (
              <button
                key={s.label}
                onClick={() => { setRaw(s.text); setError(null); }}
                disabled={loading}
                className="rounded-full border border-line px-3 py-1 text-sm transition hover:border-accent hover:text-accent"
              >
                {s.label}
              </button>
            ))}
          </div>
        </section>
      )}

      {phase !== "input" && quiz && (
        <section className="space-y-6">
          <AnnotatedError lines={quiz.lines} errorType={quiz.errorType} errorAt={quiz.errorAt} highlights={highlights} />

          {phase === "quiz" && questions[current] && (
            <QuestionCard
              q={questions[current]}
              s={states[current]}
              index={current}
              total={questions.length}
              onAnswer={answer}
              onHint={() => update(current, { hintLevel: Math.min(2, states[current].hintLevel + 1) })}
              onReveal={() => update(current, { status: "revealed" })}
              onSkip={() => update(current, { status: "skipped" })}
              onNext={next}
              onQuit={() => setPhase("finish")}
            />
          )}

          {phase === "finish" && (
            <div className="rounded-xl border border-line bg-card p-6">
              <h2 className="text-lg font-semibold">Skús teraz opraviť kód a spusti ho znova.</h2>
              <p className="mt-1 text-muted">Zmizla chyba?</p>
              <div className="mt-4 flex flex-wrap gap-3">
                <button onClick={() => finish(true)} className="rounded-lg bg-good px-4 py-2 font-medium text-white">Áno, vyriešené</button>
                <button onClick={() => finish(false)} className="rounded-lg border border-line px-4 py-2">Nie, stále tam je</button>
                <button onClick={() => finish(null)} className="px-4 py-2 text-muted underline-offset-4 hover:underline">Neskúšal/a som</button>
              </div>
            </div>
          )}

          {phase === "done" && (
            <div className="rounded-xl border border-line bg-card p-6">
              <h2 className="text-lg font-semibold">
                {solved === true ? "Výborne, chybu si opravil/a sám/sama." : solved === false ? "Nevadí – teraz už vieš, kde hľadať." : "Kvíz hotový."}
              </h2>
              <p className="mt-2 text-muted">
                Na prvý pokus bez hintu: <strong className="text-fg">{firstTry} z {questions.length}</strong>
              </p>
              {solved === false && (
                <p className="mt-2 text-sm text-muted">
                  Ak sa po oprave objavila iná chyba, vlož ju sem – je to nová hláška na prečítanie.
                </p>
              )}
              <button onClick={reset} className="mt-5 rounded-lg bg-accent px-5 py-2.5 font-medium text-accent-fg">
                Nová chyba
              </button>
            </div>
          )}
        </section>
      )}

      <footer className="mt-16 border-t border-line pt-4 text-xs text-muted">
        {m.footer}
      </footer>
    </div>
  );
}

function QuestionCard(props: {
  q: Question;
  s: QState;
  index: number;
  total: number;
  onAnswer: (o: string) => void;
  onHint: () => void;
  onReveal: () => void;
  onSkip: () => void;
  onNext: () => void;
  onQuit: () => void;
}) {
  const { q, s, index, total } = props;
  const done = s.status !== "open";
  const lastWrong = s.wrong.at(-1);

  return (
    <div className="rounded-xl border border-line bg-card p-6">
      <div className="flex items-center justify-between text-xs text-muted">
        <span className="font-mono">Otázka {index + 1}/{total}</span>
        {!done && (
          <button onClick={props.onQuit} className="hover:text-fg hover:underline">Ukončiť kvíz</button>
        )}
      </div>
      <h2 className="mt-2 text-lg font-semibold">{q.prompt}</h2>

      <div className="mt-4 grid gap-2">
        {q.options.map((o) => {
          const isWrong = s.wrong.includes(o);
          const showCorrect = done && o === q.correct && s.status !== "skipped";
          return (
            <button
              key={o}
              onClick={() => props.onAnswer(o)}
              disabled={done || isWrong}
              className={[
                "rounded-lg border px-4 py-3 text-left text-sm transition",
                ["meaning", "cause", "fix"].includes(q.key) ? "" : "font-mono",
                showCorrect ? "border-good bg-good/10" : isWrong ? "border-bad/50 bg-bad/5 text-muted line-through" : "border-line hover:border-accent",
                done && !showCorrect && !isWrong ? "opacity-50" : "",
              ].join(" ")}
            >
              {o}
            </button>
          );
        })}
      </div>

      {!done && lastWrong && (
        <p className="mt-4 text-sm text-bad">„{lastWrong}“ to nie je. Skús znova{s.hintLevel < 2 ? ", alebo si vezmi hint" : ""}.</p>
      )}

      {s.hintLevel > 0 && (
        <div className="mt-4 space-y-2">
          {q.hints.slice(0, s.hintLevel).map((h, i) => (
            <p key={i} className="rounded-md border-l-2 border-accent bg-accent/5 px-3 py-2 text-sm">
              <span className="mr-2 font-mono text-xs text-accent">HINT {i + 1}</span>{h}
            </p>
          ))}
        </div>
      )}

      {done && s.status !== "skipped" && (
        <p className="mt-4 rounded-md bg-good/10 px-3 py-2 text-sm">
          <strong>{s.status === "correct" ? "Správne. " : "Odpoveď: "}</strong>{q.explanation}
        </p>
      )}

      <div className="mt-5 flex flex-wrap items-center gap-3">
        {!done ? (
          <>
            {s.hintLevel < 2 && (
              <button onClick={props.onHint} className="rounded-lg border border-accent px-4 py-2 text-sm text-accent hover:bg-accent/10">
                {s.hintLevel === 0 ? "Chcem hint" : "Konkrétnejší hint"}
              </button>
            )}
            {(s.attempts > 0 || s.hintLevel > 0) && (
              <button onClick={props.onReveal} className="px-2 py-2 text-sm text-muted hover:text-fg hover:underline">Ukáž odpoveď</button>
            )}
            <button onClick={props.onSkip} className="px-2 py-2 text-sm text-muted hover:text-fg hover:underline">Preskočiť</button>
          </>
        ) : (
          <button onClick={props.onNext} className="rounded-lg bg-accent px-5 py-2 font-medium text-accent-fg">
            {index + 1 < total ? "Ďalej" : "Dokončiť"}
          </button>
        )}
      </div>
    </div>
  );
}
