import assert from "node:assert/strict";
import test from "node:test";
import { buildModelQuiz, MODEL_SAMPLES, parseExtracted, type Extracted } from "./modelQuiz.ts";
import { SAMPLES } from "./quiz.ts";

const sample = (label: string) => MODEL_SAMPLES.find((s) => s.label === label)!.text;

const js: Extracted = {
  language: "JavaScript",
  errorType: "TypeError",
  message: "Cannot read properties of undefined (reading 'toUpperCase')",
  file: "/home/jano/kviz/index.js",
  line: 4,
  code: "console.log(user.name.toUpperCase());",
  token: "toUpperCase",
  meaning: "Hodnota má iný typ, než operácia potrebuje.",
  wrongMeanings: ["Premenná neexistuje.", "Index je mimo poľa.", "Chýba zátvorka."],
  cause: "user.name je undefined, preto na ňom nejde zavolať toUpperCase.",
  wrongCauses: ["Súbor index.js neexistuje.", "console.log nie je funkcia.", "Chýba bodkočiarka."],
  fix: "Skontroluj, že user.name má hodnotu, skôr než zavoláš toUpperCase.",
  wrongFixes: ["Premenuj súbor.", "Zmaž console.log.", "Pridaj medzeru za zátvorku."],
};

const keys = (x: Extracted) => buildModelQuiz(sample("JavaScript"), x)!.questions.map((q) => q.key);

test("údaje od modelu, ktoré sedia s textom, dajú všetky otázky", () => {
  const quiz = buildModelQuiz(sample("JavaScript"), js)!;
  assert.deepEqual(quiz.questions.map((q) => q.key), ["line", "meaning", "token", "cause", "fix"]);
  assert.equal(quiz.lines[quiz.errorAt].startsWith("TypeError"), true);
  for (const q of quiz.questions) {
    assert.ok(q.options.includes(q.correct));
    assert.equal(new Set(q.options).size, q.options.length);
    const h = q.highlight;
    assert.ok(h.start >= 0);
    assert.notEqual(quiz.lines[h.line].slice(h.start, h.end), "");
  }
  const line = quiz.questions[0].highlight;
  assert.equal(quiz.lines[line.line].slice(line.start, line.end), "4");
});

test("typ chyby, ktorý v texte nie je, kvíz zamietne", () => {
  assert.equal(buildModelQuiz(sample("JavaScript"), { ...js, errorType: "ValueError" }), null);
});

test("bez aspoň dvoch nesprávnych možností otázka nevznikne", () => {
  assert.equal(keys({ ...js, wrongFixes: ["Premenuj súbor."] }).includes("fix"), false);
  assert.equal(keys({ ...js, wrongCauses: [js.cause, js.cause, "Chýba bodkočiarka."] }).includes("cause"), false);
  assert.equal(keys({ ...js, wrongFixes: ["Premenuj súbor.", "Zmaž vysled:ok.", "V kó: pridaj medzeru."] }).includes("fix"), false);
});

test("vymyslené číslo riadku vynechá otázku na riadok", () => {
  assert.equal(keys({ ...js, line: 7 }).includes("line"), false);
});

test("vymyslený kód alebo slovo mimo popisu vynechá otázku na slovo", () => {
  assert.equal(keys({ ...js, code: "print(user.name)" }).includes("token"), false);
  assert.equal(keys({ ...js, token: "user" }).includes("token"), false);
});

test("riadok sa hľadá za názvom súboru, nie v inom čísle", () => {
  const java: Extracted = {
    ...js,
    errorType: "java.lang.ArrayIndexOutOfBoundsException",
    message: "Index 5 out of bounds for length 3",
    file: "Main.java",
    line: 12,
    code: "",
    token: "",
  };
  const quiz = buildModelQuiz(sample("Java"), java)!;
  const line = quiz.questions.find((q) => q.key === "line")!.highlight;
  assert.equal(quiz.lines[line.line].trim(), "at Main.vypis(Main.java:12)");
  const fix = quiz.questions.find((q) => q.key === "fix")!.highlight;
  assert.equal(quiz.lines[fix.line].slice(fix.start, fix.end), "Index 5 out of bounds for length 3");
});

test("pri Python tracebacku má riadok z parsera prednosť pred modelom", () => {
  const text = SAMPLES.find((s) => s.label === "TypeError vo funkcii")!.text;
  const py: Extracted = {
    ...js,
    errorType: "TypeError",
    message: 'can only concatenate str (not "int") to str',
    file: "main.py",
    line: 10,
  };
  const line = buildModelQuiz(text, py)!.questions.find((q) => q.key === "line")!;
  assert.equal(line.correct, "4");
});

test("parseExtracted zahodí zlé typy a prázdny typ chyby", () => {
  assert.equal(parseExtracted({ errorType: "" }), null);
  assert.equal(parseExtracted("text"), null);
  const x = parseExtracted({ errorType: " KeyError ", line: "4", wrongFixes: ["a", 3, " "] })!;
  assert.equal(x.errorType, "KeyError");
  assert.equal(x.line, 0);
  assert.deepEqual(x.wrongFixes, ["a"]);
});
