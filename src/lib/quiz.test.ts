import assert from "node:assert/strict";
import test from "node:test";
import { parsePythonError } from "./parser.ts";
import { buildQuiz, SAMPLES } from "./quiz.ts";

const sample = (label: string) => SAMPLES.find((s) => s.label === label)!.text;

test("parser nájde typ, správu a miesto chyby", () => {
  const err = parsePythonError(sample("TypeError vo funkcii"))!;
  assert.equal(err.errorType, "TypeError");
  assert.equal(err.message, 'can only concatenate str (not "int") to str');
  assert.deepEqual(err.frames.map((f) => f.line), [10, 4]);
  assert.equal(err.frames[1].code, 'return "Ahoj " + meno + ", máš " + vek + " rokov"');
});

test("SyntaxError: šípka ^ nie je riadok kódu", () => {
  const err = parsePythonError(sample("SyntaxError"))!;
  assert.equal(err.frames[0].code, 'print("Ahoj"');
});

test("CRLF a text za hláškou nevadia", () => {
  const err = parsePythonError(sample("NameError").replace(/\n/g, "\r\n") + "\r\n\r\n>>> ")!;
  assert.equal(err.errorType, "NameError");
  assert.equal(err.lines.at(-1), "NameError: name 'vysledok' is not defined");
});

test("text bez hlášky vráti null", () => {
  assert.equal(buildQuiz("ahoj svet"), null);
  assert.equal(buildQuiz(""), null);
});

test("každá otázka má správnu odpoveď medzi možnosťami a zvýraznenie v hláške", () => {
  for (const s of SAMPLES) {
    const quiz = buildQuiz(s.text)!;
    assert.ok(quiz.questions.length >= 2, s.label);
    for (const q of quiz.questions) {
      assert.ok(q.options.includes(q.correct), `${s.label}/${q.key}`);
      assert.equal(new Set(q.options).size, q.options.length, `${s.label}/${q.key}`);
      assert.ok(q.highlight.start >= 0, `${s.label}/${q.key}`);
    }
  }
});

test("otázka na problémové meno", () => {
  const quiz = buildQuiz(sample("KeyError"))!;
  const q = quiz.questions.find((x) => x.key === "token")!;
  assert.equal(q.correct, "vek");
  const h = q.highlight;
  assert.equal(quiz.lines[h.line].slice(h.start, h.end), "vek");
});

test("riadok chyby je posledný File-riadok, nie volanie", () => {
  const quiz = buildQuiz(sample("TypeError vo funkcii"))!;
  const q = quiz.questions.find((x) => x.key === "line")!;
  assert.equal(q.correct, "4");
  assert.ok(q.options.includes("10"));
});

test("AttributeError: vyberie meno, ktoré je v kóde", () => {
  const quiz = buildQuiz(`Traceback (most recent call last):
  File "main.py", line 2, in <module>
    zoznam.push(1)
    ^^^^^^^^^^^
AttributeError: 'list' object has no attribute 'push'`)!;
  assert.equal(quiz.questions.find((x) => x.key === "token")?.correct, "push");
});
