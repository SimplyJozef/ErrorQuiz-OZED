export type ErrorInfo = {
  meaning: string;
  hints: [string, string];
};

export const ERROR_TYPES: Record<string, ErrorInfo> = {
  SyntaxError: {
    meaning: "Kód nie je napísaný podľa pravidiel jazyka, Python ho ani nespustil.",
    hints: [
      "Python sa k spusteniu programu vôbec nedostal. Čo musí byť v poriadku ešte pred spustením?",
      "Hľadaj chýbajúcu zátvorku, úvodzovku alebo dvojbodku na označenom riadku alebo tesne nad ním.",
    ],
  },
  IndentationError: {
    meaning: "Odsadenie riadkov (medzery na začiatku) nesedí so štruktúrou bloku.",
    hints: [
      "V Pythone má význam aj to, koľko medzier je na začiatku riadku.",
      "Skontroluj, či má blok za if/for/def odsadenie a či nemiešaš tabulátory a medzery.",
    ],
  },
  NameError: {
    meaning: "Používaš meno (premennú alebo funkciu), ktoré v tom mieste ešte neexistuje.",
    hints: [
      "Python nepozná jedno z mien, ktoré si použil.",
      "Over, či je premenná definovaná skôr, než ju použiješ, a či nemáš preklep vo veľkých/malých písmenách.",
    ],
  },
  TypeError: {
    meaning: "Operácia alebo funkcia dostala hodnotu nesprávneho typu (napr. číslo + text).",
    hints: [
      "Problém nie je v hodnote samotnej, ale v jej type.",
      "Pozri, aké typy majú hodnoty na danom riadku – napr. str a int sa nedajú sčítať bez prevodu.",
    ],
  },
  ValueError: {
    meaning: "Typ hodnoty je správny, ale jej obsah sa pre danú operáciu nehodí.",
    hints: [
      "Typ sedí, ale samotná hodnota je pre operáciu nevhodná.",
      "Častý prípad: int(\"abc\") – text sa nedá previesť na číslo. Pozri, akú hodnotu funkcia dostala.",
    ],
  },
  IndexError: {
    meaning: "Pristupuješ k pozícii v zozname (alebo reťazci), ktorá neexistuje.",
    hints: [
      "Ide o prístup k prvku podľa poradia.",
      "Indexy začínajú od 0, posledný prvok má index len(zoznam) - 1.",
    ],
  },
  KeyError: {
    meaning: "V slovníku hľadáš kľúč, ktorý v ňom nie je.",
    hints: [
      "Ide o vyhľadávanie v slovníku (dict).",
      "Kľúč uvedený v hláške v slovníku chýba – over preklep alebo použi dict.get().",
    ],
  },
  AttributeError: {
    meaning: "Objekt nemá atribút alebo metódu, ktorú voláš.",
    hints: [
      "Voláš niečo cez bodku (objekt.niečo), čo daný objekt nemá.",
      "Skontroluj typ objektu pred bodkou – napr. zoznam nemá metódu .push(), ale .append().",
    ],
  },
  ZeroDivisionError: {
    meaning: "Delíš nulou.",
    hints: [
      "Ide o matematickú operáciu, ktorá nemá výsledok.",
      "Menovateľ delenia (alebo %) má hodnotu 0 – over, odkiaľ sa tá nula vzala.",
    ],
  },
  ModuleNotFoundError: {
    meaning: "Python nenašiel modul, ktorý importuješ.",
    hints: [
      "Problém je v riadku s import.",
      "Modul buď nie je nainštalovaný (pip install …), alebo má názov s preklepom.",
    ],
  },
  ImportError: {
    meaning: "Modul existuje, ale požadované meno z neho sa nedá naimportovať.",
    hints: [
      "Modul sa našiel, ale niečo z neho nie.",
      "Over názov za „from … import“ – nemusí v module existovať alebo má iný názov.",
    ],
  },
  FileNotFoundError: {
    meaning: "Súbor na zadanej ceste neexistuje.",
    hints: [
      "Problém je s cestou k súboru.",
      "Over cestu a aktuálny priečinok, z ktorého program spúšťaš.",
    ],
  },
  UnboundLocalError: {
    meaning: "Lokálnu premennú vo funkcii čítaš skôr, než jej priradíš hodnotu.",
    hints: [
      "Ide o premennú vo vnútri funkcie.",
      "Ak vo funkcii do premennej priraďuješ, Python ju berie ako lokálnu – aj keď existuje globálna s rovnakým menom.",
    ],
  },
  RecursionError: {
    meaning: "Funkcia volá sama seba príliš veľa ráz (chýba alebo nefunguje ukončovacia podmienka).",
    hints: [
      "Funkcia volá sama seba.",
      "Over, či rekurzia má základný prípad, ktorý sa naozaj dosiahne.",
    ],
  },
};
