/**
 * Kazakh search queries. The catalog is in Russian, so a Kazakh query is
 * reworded into the Russian catalog term before the normal search runs:
 * "автоматты ажыратқыштар 16А" → "автоматический выключатель 16а".
 * Pure and dependency-free — unit tested in kazakh.test.ts.
 *
 * Words are compared after folding the nine Kazakh letters to the Russian
 * ones people type without a Kazakh keyboard, so "ажыраткыш" and "ажыратқыш"
 * are the same word. Plural, possessive and case endings are stripped.
 */

const FOLD: Record<string, string> = {
  ә: "а",
  ғ: "г",
  қ: "к",
  ң: "н",
  ө: "о",
  ұ: "у",
  ү: "у",
  һ: "х",
  і: "и",
};

/** Lowercase text with Kazakh letters replaced by the closest Russian ones. */
export function foldKazakh(text: string): string {
  return text.toLowerCase().replace(/[әғқңөұүһі]/g, (ch) => FOLD[ch]);
}

/** Kazakh term → the words the catalog uses. A longer phrase wins over a shorter one. */
const TERMS: [string, string][] = [
  // кабель и провод
  ["кәбіл", "кабель"],
  ["мыс кабель", "кабель медный"],
  ["мыс кәбіл", "кабель медный"],
  ["алюминий кабель", "кабель алюминиевый"],
  ["алюминий кәбіл", "кабель алюминиевый"],
  ["күштік кабель", "кабель"],
  ["күштік кәбіл", "кабель"],
  ["бақылау кабелі", "контрольный кабель"],
  ["сым", "провод"],
  // автоматы и коммутация
  ["автоматты ажыратқыш", "автоматический выключатель"],
  ["вакуумдық ажыратқыш", "вакуумный выключатель"],
  ["жүктеме ажыратқыш", "выключатель нагрузки"],
  ["ажыратқыш", "выключатель"],
  ["сөндіргіш", "выключатель"],
  ["айырғыш", "разъединитель"],
  ["магниттік іске қосқыш", "магнитный пускатель"],
  ["іске қосқыш", "пускатель"],
  ["ауыстырып қосқыш", "переключатель"],
  ["уақыт релесі", "реле времени"],
  ["батырма", "кнопка"],
  // защита
  ["сақтандырғыш", "предохранитель"],
  ["балқымалы ендірме", "плавкая вставка"],
  ["разрядтағыш", "разрядник"],
  ["асқын кернеу шектегіш", "ограничитель перенапряжения"],
  // изоляторы и линейная арматура
  ["аспалы оқшаулағыш", "подвесной изолятор"],
  ["қадалы оқшаулағыш", "штыревой изолятор"],
  ["тірек оқшаулағыш", "опорный изолятор"],
  ["өтпелі оқшаулағыш", "проходной изолятор"],
  ["шина оқшаулағыш", "шинный изолятор"],
  ["оқшаулағыш", "изолятор"],
  ["қысқыш", "зажим"],
  ["сырға", "серьга"],
  ["құлақша", "ушко"],
  ["темірбетон баған", "стойка св"],
  ["баған", "стойка"],
  ["тірек", "опора"],
  ["тартқыш", "оттяжка"],
  // кабельная арматура
  ["кабель ұштық", "кабельный наконечник"],
  ["ұштық", "наконечник"],
  ["шеткі муфта", "концевая муфта"],
  ["жалғағыш муфта", "соединительная муфта"],
  ["термоотырғызылатын түтік", "термоусадочная трубка"],
  ["жылу шөгетін түтік", "термоусадочная трубка"],
  ["жылудан шөгетін түтік", "термоусадочная трубка"],
  ["түтік", "трубка"],
  ["құбыр", "труба"],
  ["қамыт", "хомут"],
  ["оқшаулау таспасы", "изолента"],
  ["оқшаулағыш таспа", "изолента"],
  ["таспа", "лента"],
  // трансформаторы
  ["күштік трансформатор", "силовой трансформатор"],
  ["майлы трансформатор", "масляный трансформатор"],
  ["құрғақ трансформатор", "сухой трансформатор"],
  ["ток трансформатор", "трансформатор тока"],
  ["кернеу трансформатор", "трансформатор напряжения"],
  ["трансформаторлық қосалқы станция", "трансформаторная подстанция"],
  ["қосалқы станция", "подстанция"],
  // шины, щиты, учёт, свет
  ["мыс шина", "шина медная"],
  ["алюминий шина", "шина алюминиевая"],
  ["қалқан", "щит"],
  ["қорап", "коробка"],
  ["есептегіш", "счетчик"],
  ["жарықдиодты шам", "светодиодная лампа"],
  ["шамдал", "светильник"],
  ["шам", "лампа"],
  // крепёж и инструмент
  ["бұрауыш", "отвертка"],
  ["бұрағыш", "отвертка"],
  ["балға", "молоток"],
  ["кілт", "ключ"],
  ["бұрғы", "сверло"],
  ["сомын", "гайка"],
  ["тығырық", "шайба"],
  ["бұрандама", "болт"],
  ["құлып", "замок"],
  ["қолғап", "перчатки"],
];

/** Words shared with Russian: reworded only when they carry a clearly Kazakh ending ("муфталар", "кабелі"). */
const SHARED: [string, string][] = [
  ["кабель", "кабель"],
  ["кабел", "кабель"],
  ["трансформатор", "трансформатор"],
  ["изолятор", "изолятор"],
  ["автомат", "автомат"],
  ["контактор", "контактор"],
  ["муфта", "муфта"],
  ["траверс", "траверса"],
  ["траверса", "траверса"],
  ["реле", "реле"],
  ["гильза", "гильза"],
  ["шина", "шина"],
  ["болт", "болт"],
  ["рубильник", "рубильник"],
  ["розетка", "розетка"],
  ["клемма", "клемма"],
  ["лампа", "лампа"],
  ["лента", "лента"],
  ["счетчик", "счетчик"],
  ["шкаф", "шкаф"],
];

/** Shopping words that no product name contains: "кабель бағасы", "сым сатып алу". */
const NOISE = new Set(
  ["баға", "бағасы", "бағалары", "сатып", "алу", "аламын", "керек", "және", "үшін", "арналған"].map(
    foldKazakh
  )
);

/** Kazakh words spelled like a product mark: "ШАМ 30/17" is a washer, "шам" is a lamp. */
const MARK_LOOKALIKES = new Set(["шам"]);

const PLURAL = "(?:лар|лер|дар|дер|тар|тер)";
const POSSESSIVE = "(?:ы|и|сы|си)";
const CASE =
  "(?:ны|ни|ды|ди|ты|ти|н|нын|нин|дын|дин|тын|тин|га|ге|ка|ке|на|не|да|де|та|те|нда|нде|дан|ден|тан|тен|нан|нен|мен|бен|пен)";
const ENDING_RE = new RegExp(`^${PLURAL}?${POSSESSIVE}?${CASE}?$`);
const CLEAR_ENDING_RE = new RegExp(`^(?:${PLURAL}${POSSESSIVE}?${CASE}?|(?:сы|си)${CASE}?)$`);
const KAZAKH_LETTER_RE = /[әғқңөұүһі]/;

/** Final к/п soften before a vowel: ұштық → ұштығы, қорап → қорабы. */
function stems(word: string): string[] {
  if (word.endsWith("к")) return [word, `${word.slice(0, -1)}г`];
  if (word.endsWith("п")) return [word, `${word.slice(0, -1)}б`];
  return [word];
}

function isFormOf(folded: string, term: string): boolean {
  return stems(term).some((stem, i) => {
    if (!folded.startsWith(stem)) return false;
    const rest = folded.slice(stem.length);
    // the softened stem exists only before a vowel ending
    return i === 0 ? ENDING_RE.test(rest) : /^[ыи]/.test(rest) && ENDING_RE.test(rest);
  });
}

const FOLDED_TERMS = TERMS.map(([kk, ru]) => ({ words: foldKazakh(kk).split(" "), ru })).sort(
  (a, b) => b.words.length - a.words.length
);

function sharedWord(raw: string, folded: string): string | null {
  for (const [stem, ru] of SHARED) {
    if (!folded.startsWith(stem)) continue;
    const rest = folded.slice(stem.length);
    if (CLEAR_ENDING_RE.test(rest)) return ru;
    if (rest && KAZAKH_LETTER_RE.test(raw.toLowerCase()) && ENDING_RE.test(rest)) return ru;
  }
  return null;
}

/**
 * The query in the catalog's Russian terms, or null when it holds no known
 * Kazakh word. Marks, sizes and unknown words stay as typed.
 */
export function translateKazakh(query: string): string | null {
  const raw = query.trim().split(/\s+/).filter(Boolean);
  const folded = raw.map((w) => foldKazakh(w).replace(/^[^a-zа-яё0-9]+|[^a-zа-яё0-9]+$/g, ""));
  const hasNumber = /\d/.test(query);
  const out: string[] = [];
  let translated = false;
  let i = 0;
  while (i < raw.length) {
    const term = FOLDED_TERMS.find(
      ({ words }) =>
        i + words.length <= raw.length &&
        !(hasNumber && words.length === 1 && MARK_LOOKALIKES.has(words[0])) &&
        words.every((w, k) => isFormOf(folded[i + k], w))
    );
    if (term) {
      out.push(term.ru);
      translated = true;
      i += term.words.length;
      continue;
    }
    if (raw.length > 1 && NOISE.has(folded[i])) {
      translated = true;
      i++;
      continue;
    }
    const shared = sharedWord(raw[i], folded[i]);
    if (shared) translated = true;
    out.push(shared ?? raw[i]);
    i++;
  }
  return translated && out.length ? out.join(" ") : null;
}
