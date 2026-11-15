// Prototyp: pevne pripravené príklady a kvízy. Nič sa neparsuje ani neukladá.

export type Highlight = { line: number; text: string };

export type Question = {
  key: string;
  prompt: string;
  options: string[];
  correct: string;
  hints: [string, string];
  explanation: string;
  /** čo sa v hláške zvýrazní po uzavretí otázky */
  highlight: Highlight;
};

export type Example = {
  id: string;
  label: string;
  errorType: string;
  text: string;
  questions: Question[];
};

const MEANING = {
  SyntaxError: "Kód nie je napísaný podľa pravidiel jazyka, Python ho ani nespustil.",
  NameError: "Používaš meno (premennú alebo funkciu), ktoré v tom mieste ešte neexistuje.",
  TypeError: "Operácia alebo funkcia dostala hodnotu nesprávneho typu (napr. číslo + text).",
  KeyError: "V slovníku hľadáš kľúč, ktorý v ňom nie je.",
  IndexError: "Pristupuješ k pozícii v zozname (alebo reťazci), ktorá neexistuje.",
  IndentationError: "Odsadenie riadkov (medzery na začiatku) nesedí so štruktúrou bloku.",
  ModuleNotFoundError: "Python nenašiel modul, ktorý importuješ.",
  ZeroDivisionError: "Delíš nulou.",
};

const HINT_TYPE: [string, string] = [
  "Typ chyby je napísaný v hláške – zvyčajne úplne dole.",
  "Je to slovo pred dvojbodkou na poslednom riadku hlášky.",
];

export const EXAMPLES: Example[] = [
  {
    id: "name",
    label: "NameError",
    errorType: "NameError",
    text: `Traceback (most recent call last):
  File "main.py", line 7, in <module>
    print(vysledok)
NameError: name 'vysledok' is not defined`,
    questions: [
      {
        key: "line",
        prompt: "Na ktorom riadku tvojho kódu chyba nastala?",
        options: ["6", "7", "8", "9"],
        correct: "7",
        hints: [
          "Hľadaj v hláške riadok začínajúci na File \"…\", line …",
          "Číslo riadku je hneď za slovom „line“.",
        ],
        explanation: "Riadok File \"main.py\", line 7 hovorí, kde chyba nastala.",
        highlight: { line: 1, text: "line 7" },
      },
      {
        key: "type",
        prompt: "O aký typ chyby ide?",
        options: ["TypeError", "NameError", "KeyError", "SyntaxError"],
        correct: "NameError",
        hints: HINT_TYPE,
        explanation: "Posledný riadok začína „NameError:“ – to je typ chyby, za dvojbodkou je jej popis.",
        highlight: { line: 3, text: "NameError" },
      },
      {
        key: "meaning",
        prompt: "Čo znamená NameError?",
        options: [MEANING.TypeError, MEANING.NameError, MEANING.ModuleNotFoundError, MEANING.SyntaxError],
        correct: MEANING.NameError,
        hints: [
          "Python nepozná jedno z mien, ktoré si použil.",
          "Over, či je premenná definovaná skôr, než ju použiješ, a či nemáš preklep.",
        ],
        explanation: `NameError: ${MEANING.NameError}`,
        highlight: { line: 3, text: "name 'vysledok' is not defined" },
      },
      {
        key: "token",
        prompt: "Ktorá časť riadku „print(vysledok)“ chybu spôsobila?",
        options: ["print", "vysledok"],
        correct: "vysledok",
        hints: [
          "Popis za dvojbodkou často priamo menuje problémovú vec.",
          "Pozri, čo je v hláške v úvodzovkách.",
        ],
        explanation: "Hláška hovorí name 'vysledok' is not defined – premenná vysledok v tom mieste neexistuje.",
        highlight: { line: 2, text: "vysledok" },
      },
    ],
  },
  {
    id: "type",
    label: "TypeError vo funkcii",
    errorType: "TypeError",
    text: `Traceback (most recent call last):
  File "main.py", line 10, in <module>
    pozdrav("Jano", 20)
  File "main.py", line 4, in pozdrav
    return "Ahoj " + meno + ", máš " + vek + " rokov"
TypeError: can only concatenate str (not "int") to str`,
    questions: [
      {
        key: "line",
        prompt: "Na ktorom riadku tvojho kódu chyba nastala?",
        options: ["3", "10", "4", "5"],
        correct: "4",
        hints: [
          "V hláške sú dva riadky File … – ktorý z nich je miesto chyby?",
          "Traceback sa číta zdola nahor – posledný File-riadok je miesto, kde chyba vznikla.",
        ],
        explanation:
          "Posledný záznam File \"main.py\", line 4 je miesto chyby. Riadok 10 je len volanie funkcie pozdrav, ktoré k nej viedlo.",
        highlight: { line: 3, text: "line 4" },
      },
      {
        key: "type",
        prompt: "O aký typ chyby ide?",
        options: ["SyntaxError", "TypeError", "KeyError", "IndentationError"],
        correct: "TypeError",
        hints: HINT_TYPE,
        explanation: "Posledný riadok začína „TypeError:“ – to je typ chyby.",
        highlight: { line: 5, text: "TypeError" },
      },
      {
        key: "meaning",
        prompt: "Čo znamená TypeError?",
        options: [MEANING.IndexError, MEANING.IndentationError, MEANING.TypeError, MEANING.ZeroDivisionError],
        correct: MEANING.TypeError,
        hints: [
          "Problém nie je v hodnote samotnej, ale v jej type.",
          "Popis hovorí, že str (text) sa nedá spojiť s int (číslom).",
        ],
        explanation: `TypeError: ${MEANING.TypeError}`,
        highlight: { line: 5, text: 'can only concatenate str (not "int") to str' },
      },
      {
        key: "token",
        prompt: "Ktorá hodnota na riadku 4 má nesprávny typ?",
        options: ["meno", "\"Ahoj \"", "vek", "\" rokov\""],
        correct: "vek",
        hints: [
          "Hláška hovorí (not \"int\") – hľadaj hodnotu, ktorá je číslo.",
          "Pozri sa, čo sa do funkcie posiela na riadku 10: pozdrav(\"Jano\", 20).",
        ],
        explanation: "vek má hodnotu 20 (int) a spája sa s textom. Treba ho previesť: str(vek).",
        highlight: { line: 4, text: "vek" },
      },
    ],
  },
  {
    id: "syntax",
    label: "SyntaxError",
    errorType: "SyntaxError",
    text: `  File "main.py", line 3
    print("Ahoj"
         ^
SyntaxError: '(' was never closed`,
    questions: [
      {
        key: "line",
        prompt: "Na ktorom riadku tvojho kódu chyba nastala?",
        options: ["2", "3", "4", "5"],
        correct: "3",
        hints: [
          "Aj pri SyntaxError je v hláške riadok File \"…\", line …",
          "Číslo riadku je hneď za slovom „line“ v prvom riadku hlášky.",
        ],
        explanation: "File \"main.py\", line 3 – chyba je na riadku 3. Šípka ^ ukazuje miesto v riadku.",
        highlight: { line: 0, text: "line 3" },
      },
      {
        key: "type",
        prompt: "O aký typ chyby ide?",
        options: ["KeyError", "IndentationError", "NameError", "SyntaxError"],
        correct: "SyntaxError",
        hints: HINT_TYPE,
        explanation: "Posledný riadok začína „SyntaxError:“ – to je typ chyby.",
        highlight: { line: 3, text: "SyntaxError" },
      },
      {
        key: "meaning",
        prompt: "Čo znamená SyntaxError?",
        options: [MEANING.IndentationError, MEANING.ModuleNotFoundError, MEANING.SyntaxError, MEANING.TypeError],
        correct: MEANING.SyntaxError,
        hints: [
          "Python sa k spusteniu programu vôbec nedostal.",
          "Hľadaj chýbajúcu zátvorku, úvodzovku alebo dvojbodku.",
        ],
        explanation: `SyntaxError: ${MEANING.SyntaxError}`,
        highlight: { line: 3, text: "'(' was never closed" },
      },
      {
        key: "token",
        prompt: "Čo v riadku print(\"Ahoj\" chýba?",
        options: ["úvodzovka \"", "zatváracia zátvorka )", "dvojbodka :", "čiarka ,"],
        correct: "zatváracia zátvorka )",
        hints: [
          "Prečítaj si popis za dvojbodkou – čo nebolo „closed“?",
          "Zátvorka ( sa otvorila, ale nikde sa nezatvorila.",
        ],
        explanation: "'(' was never closed – otváracia zátvorka nemá k sebe zatváraciu. Správne: print(\"Ahoj\").",
        highlight: { line: 1, text: "(" },
      },
    ],
  },
  {
    id: "key",
    label: "KeyError",
    errorType: "KeyError",
    text: `Traceback (most recent call last):
  File "main.py", line 5, in <module>
    print(student["vek"])
KeyError: 'vek'`,
    questions: [
      {
        key: "line",
        prompt: "Na ktorom riadku tvojho kódu chyba nastala?",
        options: ["4", "5", "6", "7"],
        correct: "5",
        hints: [
          "Hľadaj v hláške riadok začínajúci na File \"…\", line …",
          "Číslo riadku je hneď za slovom „line“.",
        ],
        explanation: "Riadok File \"main.py\", line 5 hovorí, kde chyba nastala.",
        highlight: { line: 1, text: "line 5" },
      },
      {
        key: "type",
        prompt: "O aký typ chyby ide?",
        options: ["IndexError", "NameError", "KeyError", "TypeError"],
        correct: "KeyError",
        hints: HINT_TYPE,
        explanation: "Posledný riadok začína „KeyError:“ – to je typ chyby.",
        highlight: { line: 3, text: "KeyError" },
      },
      {
        key: "meaning",
        prompt: "Čo znamená KeyError?",
        options: [MEANING.IndexError, MEANING.KeyError, MEANING.NameError, MEANING.ZeroDivisionError],
        correct: MEANING.KeyError,
        hints: [
          "Ide o vyhľadávanie v slovníku (dict).",
          "Kľúč uvedený v hláške v slovníku chýba.",
        ],
        explanation: `KeyError: ${MEANING.KeyError}`,
        highlight: { line: 3, text: "'vek'" },
      },
      {
        key: "token",
        prompt: "Ktorý kľúč v slovníku chýba?",
        options: ["student", "print", "vek"],
        correct: "vek",
        hints: [
          "Pri KeyError je za dvojbodkou samotný kľúč.",
          "student je slovník, v hranatých zátvorkách je kľúč.",
        ],
        explanation: "KeyError: 'vek' – slovník student nemá kľúč \"vek\". Over preklep alebo použi student.get(\"vek\").",
        highlight: { line: 2, text: "\"vek\"" },
      },
    ],
  },
];

const normalize = (s: string) =>
  s.replace(/\r\n?/g, "\n").split("\n").map((l) => l.trimEnd()).join("\n").trim();

/** Prototyp nič neparsuje – len porovná vložený text s pripravenými príkladmi. */
export function findExample(text: string): Example | undefined {
  const n = normalize(text);
  return EXAMPLES.find((e) => normalize(e.text) === n);
}
