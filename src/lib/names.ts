// Finds one person's name across spellings, scripts and languages (Europe and USA, 1600-1950).
import groups from "./given-names.json";

const CYRILLIC: Record<string, string> = {
  а: "a",
  б: "b",
  в: "v",
  г: "g",
  ґ: "g",
  д: "d",
  е: "e",
  ё: "e",
  є: "ye",
  ж: "zh",
  з: "z",
  и: "i",
  і: "i",
  ї: "yi",
  й: "y",
  к: "k",
  л: "l",
  м: "m",
  н: "n",
  о: "o",
  п: "p",
  р: "r",
  с: "s",
  т: "t",
  у: "u",
  ў: "u",
  ф: "f",
  х: "kh",
  ц: "ts",
  ч: "ch",
  ш: "sh",
  щ: "shch",
  ъ: "",
  ы: "y",
  ь: "",
  э: "e",
  ю: "yu",
  я: "ya",
  ѣ: "e",
  ѳ: "f",
  ѵ: "i",
};
const SPECIAL: Record<string, string> = {
  ß: "ss",
  æ: "ae",
  œ: "oe",
  ø: "o",
  ł: "l",
  đ: "d",
  ð: "d",
  þ: "th",
  ĳ: "ij",
};
const HAS_CYRILLIC = /\p{Script=Cyrillic}/u;
// Letters or positions that pre-1918 Russian does not have. "і" before a consonant is Ukrainian or Belarusian.
const UKRAINIAN =
  /[єїґў]|і(?![аеёиоуыэюяйєіѣъ])\p{Script=Cyrillic}|\p{Script=Cyrillic}['’ʼ]\p{Script=Cyrillic}/u;

export function toLatin(text: string): string {
  let s = text
    .normalize("NFC")
    .toLowerCase()
    .replace(/['’ʼ‘`´]/g, "");
  if (HAS_CYRILLIC.test(s)) {
    const ukrainian = UKRAINIAN.test(s);
    let out = "";
    for (const c of s) {
      if (ukrainian && c === "г") out += "h";
      else if (ukrainian && c === "и") out += "y";
      else out += CYRILLIC[c] ?? c;
    }
    s = out;
  }
  return s
    .replace(/[ßæœøłđðþĳ]/g, (c) => SPECIAL[c]!)
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/[^a-z]+/g, " ")
    .trim();
}

/** Turns Polish and Czech letters into their sound before the accents are lost. */
function accented(word: string): string {
  return word
    .replace(/[čć]/g, "ch")
    .replace(/[šś]/g, "sh")
    .replace(/[žżź]/g, "zh")
    .replace(/ř/g, "rz")
    .replace(/[óů]/g, "u")
    .replace(/ą(?=[bp])/g, "om")
    .replace(/ą/g, "on")
    .replace(/ę/g, "en");
}

/** Sound-alike form of one Latin word. Capitals stand for sounds: C = ch, S = sh, Z = zh. */
function sound(latin: string): string {
  let s = latin
    .replace(/^mc/, "mac")
    .replace(/shch|szcz|schtsch|stsch/g, "SC")
    .replace(/tsch|tch|cz/g, "C")
    .replace(/sch|sh|sz/g, "S")
    .replace(/dzh/g, "i")
    .replace(/zh/g, "Z")
    .replace(/(?<=[ptk])rz/g, "S")
    .replace(/^rz(?=[aeiouy])|(?<=[bdg])rz/g, "Z")
    .replace(/kh/g, "h")
    .replace(/(?<=a|o|u|ei)ch(?![aeiouy])|ch(?=[bdfghklmnrstvw])/g, "h")
    .replace(/ch/g, "C")
    .replace(
      /(?<=[aeiouy])(ck|zk|dzk)(?=(i|y|a|ii|iy|aya)$)|dzk(?=(i|y|a)$)/g,
      "tsk",
    )
    .replace(/ck/g, "k")
    .replace(/c$|c(?=[eiy])/g, "ts")
    .replace(/c/g, "k")
    .replace(/tz/g, "ts")
    .replace(/(?<=[lnr])z(?![aeiouy])/g, "ts")
    .replace(/ph/g, "f")
    .replace(/th/g, "t")
    .replace(/x/g, "ks")
    .replace(/q/g, "k")
    .replace(/w/g, "v")
    .replace(/v[iy](ts|C)$/, "viC")
    .replace(/ay|ai|ey|ei|aj|ej|ij/g, "ai")
    .replace(/eu|oy/g, "oi")
    .replace(/[jy]/g, "i")
    .replace(/(?<!^)ie/g, "i")
    .replace(/ae/g, "a")
    .replace(/oe/g, "o")
    .replace(/(?<![aoeik])ue/g, "u")
    .replace(/gh/g, "g")
    .replace(/aue(?=r)/g, "au")
    .replace(/(?<=[aeiou])h(?![aeiou])/g, "")
    .replace(/(.)\1+/g, "$1")
    .replace(/dt/g, "t")
    .replace(/d$/, "t");
  if (s.length >= 5) {
    s = s
      .replace(/(sk|tsk)(aia|oi|a)$/, "$1i")
      .replace(/(o|e)(v|f)$/, "$1v")
      .replace(/eva$/, "ev")
      .replace(/(?<=[^aeiou])ina$/, "in")
      .replace(/aia$/, "i")
      .replace(/(?<=[^aeiou])oi$/, "i")
      .replace(/s[oe]n$/, "sen")
      .replace(/(?<=[^aeiou])e$/, "");
  }
  return s;
}

/** All sound keys of one word as written. The first is the main one. */
function sounds(word: string): string[] {
  const lower = word.normalize("NFC").toLowerCase();
  const latin = toLatin(lower).replaceAll(" ", "");
  if (!latin) return [];
  const forms = [latin];
  if (HAS_CYRILLIC.test(lower)) {
    // Cyrillic writes a foreign h as г, and Ukrainian h is Russian g.
    if (lower.includes("ў")) forms.push(toLatin(lower.replaceAll("ў", "в")));
    if (lower.includes("г"))
      forms.push(
        toLatin(lower.replaceAll("г", UKRAINIAN.test(lower) ? "ґ" : "h")),
      );
  } else {
    const marked = accented(lower);
    if (marked !== lower) forms.push(toLatin(marked).replaceAll(" ", ""));
    // Russian ё (yo) is usually written as е.
    if (latin.includes("yo")) forms.push(latin.replace("yo", "e"));
    // English and Dutch y between consonants often stands for ai: Snyder, Dykstra.
    if (/[^aeiou]y[^aeiouy]/.test(latin))
      forms.push(latin.replace(/(?<=[^aeiou])y(?=[^aeiouy])/, "ai"));
  }
  // German v sounds like f.
  if (latin.startsWith("v")) forms.push("f" + latin.slice(1));
  const out = new Set<string>();
  for (const form of forms) {
    const key = sound(form);
    out.add(key);
    // Immigrants often lost the "ch": Schmidt became Smidt, Schwartz became Swartz.
    if (/^S[lmnrv]/.test(key)) out.add("s" + key.slice(1));
    // Czech -ová and Russian -ova: also try the name without the ending.
    if (key.length >= 6 && key.endsWith("ova"))
      out.add(key.slice(0, -1)).add(key.slice(0, -3));
  }
  return [...out];
}

const GIVEN = new Map<string, string>();
for (const [group, forms] of Object.entries(
  groups as Record<string, string[]>,
)) {
  for (const form of forms) GIVEN.set(toLatin(form).replaceAll(" ", ""), group);
}

export function givenGroup(name: string): string | null {
  return GIVEN.get(toLatin(name).replaceAll(" ", "")) ?? null;
}

const PARTICLES = new Set(
  "van von der den de ten ter te het t vom zu zum zur le la du des af av o mac mc ni ван фон дер де".split(
    " ",
  ),
);

/** Splits into words, keeping the original spelling. Apostrophes join: O'Brien is one word. */
function words(text: string): string[] {
  return (
    text
      .normalize("NFC")
      .replace(/['’ʼ‘`´.]/g, (c) => (c === "." ? " " : "’"))
      .match(/[\p{L}\p{M}’]+/gu) ?? []
  );
}

/** Joins particles to the word after them: ["van", "der", "Berg"] -> one part with head "Berg". */
function parts(list: string[]): { head: string; full: string }[] {
  const out: { head: string; full: string }[] = [];
  let pending = "";
  list.forEach((word, i) => {
    const latin = toLatin(word);
    if (i < list.length - 1 && PARTICLES.has(latin)) pending += word;
    else {
      // O'Brien written as one word can also appear as Brien.
      const head = /^[oOÓó]’/.test(word) ? word.slice(2) : word;
      out.push({ head, full: pending + word });
      pending = "";
    }
  });
  return out;
}

export function nameKeys(text: string): string[] {
  const keys = new Set<string>();
  for (const { head, full } of parts(words(text))) {
    for (const word of head === full ? [full] : [full, head]) {
      const latin = toLatin(word).replaceAll(" ", "");
      if (!latin) continue;
      keys.add("l:" + latin);
      for (const s of sounds(word)) keys.add("s:" + s);
      const group = GIVEN.get(latin);
      if (group) keys.add("g:" + group);
    }
  }
  return [...keys];
}

interface Name {
  given: string[];
  surname: string[]; // words of the surname; more than one only when hyphenated
  particle: string;
}

const PATRONYMIC =
  /(ovich|evich|yevich|ovych|ovna|evna|ichna|ivna|yich|ilich)$/;

function parse(text: string): Name {
  const comma = text.indexOf(",");
  if (comma >= 0) text = text.slice(comma + 1) + " " + text.slice(0, comma);
  const hyphenated = text.trim().split(/\s+/);
  const list = parts(words(text));
  const isGiven = (w: string) => givenGroup(w) !== null;
  if (!list.length) return { given: [], surname: [], particle: "" };
  if (list.length === 1 && comma < 0 && isGiven(list[0]!.full))
    return { given: [list[0]!.full], surname: [], particle: "" };

  let at = list.length - 1;
  if (comma < 0 && list.length > 1) {
    const first = list[0]!.full;
    const last = toLatin(list[at]!.full);
    // Surname first: "Иванов Иван Петрович", "Kowalski Jan".
    if (
      !isGiven(first) &&
      ((list.length > 2 && PATRONYMIC.test(last)) || isGiven(list[at]!.full))
    )
      at = 0;
  }
  const chosen = list[at]!;
  let rest = list.filter((_, i) => i !== at).map((p) => p.full);
  if (rest.length > 1)
    rest = rest.filter((w, i) => i === 0 || !PATRONYMIC.test(toLatin(w)));

  let surname = [chosen.head];
  // Smith-Jones: the two halves were split into separate words above.
  const joined = hyphenated.find(
    (w) => /\p{L}-\p{L}/u.test(w) && words(w).at(-1) === chosen.head,
  );
  if (joined) {
    surname = words(joined);
    rest = rest.filter((w) => !surname.includes(w));
  }
  const particle = chosen.full.slice(
    0,
    chosen.full.length - chosen.head.length,
  );
  return { given: rest, surname, particle };
}

/** True if the two differ by one added, lost, changed or swapped letter. */
function oneEdit(a: string, b: string): boolean {
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  return (
    a.slice(i + 1) === b.slice(i + 1) ||
    a.slice(i) === b.slice(i + 1) ||
    a.slice(i + 1) === b.slice(i) ||
    (a[i] === b[i + 1] &&
      a[i + 1] === b[i] &&
      a.slice(i + 2) === b.slice(i + 2))
  );
}

function wordScore(a: string, b: string): number {
  if (toLatin(a) === toLatin(b)) return 1;
  const x = sounds(a);
  const y = sounds(b);
  if (x.some((k) => y.includes(k))) return 0.92;
  if (
    x[0] &&
    y[0] &&
    Math.min(x[0].length, y[0].length) >= 5 &&
    oneEdit(x[0], y[0])
  )
    return 0.5;
  return 0;
}

function surnameScore(a: Name, b: Name): number {
  let best = 0;
  for (const x of a.surname) {
    for (const y of b.surname) {
      const whole = wordScore(a.particle + x, b.particle + y);
      // Dropping a particle or O' is common but loses a little.
      best = Math.max(
        best,
        whole,
        wordScore(x, y) * (a.particle === b.particle ? 1 : 0.95),
      );
    }
  }
  // One half of a double surname is only a partial match.
  return a.surname.length === b.surname.length ? best : best * 0.75;
}

function givenScore(a: string[], b: string[]): number {
  let best = 0;
  a.forEach((x, i) => {
    b.forEach((y, j) => {
      const lx = toLatin(x);
      const ly = toLatin(y);
      const gx = GIVEN.get(lx);
      const gy = GIVEN.get(ly);
      let s: number;
      if (lx === ly) s = 1;
      else if (gx && gy) s = gx === gy ? 0.95 : 0;
      else if (lx.length === 1 || ly.length === 1)
        s = lx[0] === ly[0] ? 0.6 : 0;
      else s = wordScore(x, y) * 0.9;
      // A match on a middle name counts a little less.
      best = Math.max(best, i === 0 || j === 0 ? s : s * 0.9);
    });
  });
  return best;
}

export function scoreName(query: string, candidate: string): number {
  const a = parse(query);
  const b = parse(candidate);
  const hasSurname = a.surname.length > 0 && b.surname.length > 0;
  const hasGiven = a.given.length > 0 && b.given.length > 0;
  if (!hasSurname && !hasGiven) return 0;
  const surname = hasSurname ? surnameScore(a, b) : 0.5;
  const given = hasGiven ? givenScore(a.given, b.given) : 0.5;
  const score = 0.7 * surname + 0.3 * given;
  if (!hasSurname) return score;
  if (surname === 0) return 0.3 * given;
  return surname < 0.8 ? Math.min(score, 0.65) : score;
}
