import { toHiragana } from "wanakana";
import type { TokenizedWord } from "@/types/learning";

export interface RawKuromojiFeature {
  surface_form: string;
  pos: string;
  pos_detail_1: string;
  basic_form?: string;
  reading?: string;
}

const KANJI_REGEX = /[\u4e00-\u9faf\u3400-\u4dbf]/;
const BRACKET_OR_SPACE = /^[\s【】「」（）()、。！？・＿★\n\r]+$/;

const HELPER_VERBS = new Set([
  "いる",
  "ある",
  "おく",
  "みる",
  "しまう",
  "くる",
  "いく",
  "なる",
  "くださる",
  "いただく",
  "あげる",
  "もらう",
  "くれる",
  "おる",
]);

function readingOf(raw: RawKuromojiFeature): string {
  const r = raw.reading && raw.reading !== "*" ? raw.reading : "";
  return r ? toHiragana(r) : raw.surface_form;
}

function basicOf(raw: RawKuromojiFeature): string {
  return raw.basic_form && raw.basic_form !== "*" ? raw.basic_form : raw.surface_form;
}

function isBoundaryFeature(raw: RawKuromojiFeature): boolean {
  return (
    raw.pos === "記号" ||
    raw.surface_form === "【" ||
    raw.surface_form === "】" ||
    BRACKET_OR_SPACE.test(raw.surface_form)
  );
}

/**
 * Merges Kuromoji's overly granular atomic morphemes into natural study units
 * (complete conjugated predicates, suru-verbs, copula negatives/pasts, katakana・compound nouns,
 * honorific prefixes, and number+counter units) while preserving dictionary `basicForm` and `【...】` bounds.
 */
export function mergeKuromojiFeatures(rawTokens: RawKuromojiFeature[]): TokenizedWord[] {
  const merged: TokenizedWord[] = [];
  let i = 0;

  while (i < rawTokens.length) {
    const head = rawTokens[i];
    if (isBoundaryFeature(head)) {
      const surface = head.surface_form;
      merged.push({
        surface,
        basicForm: surface,
        readingHiragana: surface,
        pos: head.pos,
        posDetail: head.pos_detail_1,
        hasKanji: KANJI_REGEX.test(surface),
        isContentWord: false,
      });
      i += 1;
      continue;
    }

    let surface = head.surface_form;
    let readingHiragana = readingOf(head);
    let basicForm = basicOf(head);
    let pos = head.pos;
    let posDetail = head.pos_detail_1;
    let cursor = i + 1;

    // 1. Honorific prefix (お / ご) + Noun or Masu-stem Verb (e.g., お願い, ご飯, お読み, お持ち)
    if (head.pos === "接頭詞" && cursor < rawTokens.length) {
      const next = rawTokens[cursor];
      if (!isBoundaryFeature(next) && (next.pos === "名詞" || next.pos === "動詞")) {
        surface += next.surface_form;
        readingHiragana += readingOf(next);
        basicForm = head.surface_form + basicOf(next);
        pos = next.pos;
        posDetail = next.pos_detail_1;
        cursor += 1;
      }
    }

    // 2. Compound foreign/katakana middle-dot names (e.g., マイク・ミラー)
    if (pos === "名詞") {
      while (
        cursor + 1 < rawTokens.length &&
        rawTokens[cursor].surface_form === "・" &&
        !isBoundaryFeature(rawTokens[cursor + 1]) &&
        rawTokens[cursor + 1].pos === "名詞"
      ) {
        const dot = rawTokens[cursor];
        const nextNoun = rawTokens[cursor + 1];
        surface += dot.surface_form + nextNoun.surface_form;
        readingHiragana += dot.surface_form + readingOf(nextNoun);
        basicForm = surface;
        cursor += 2;
      }
    }

    // 3. JLPT code / Alphanumeric + digit (e.g., N + 3 -> N3)
    if (
      pos === "名詞" &&
      /^[A-Za-z]+$/.test(surface) &&
      cursor < rawTokens.length &&
      !isBoundaryFeature(rawTokens[cursor]) &&
      rawTokens[cursor].pos === "名詞" &&
      rawTokens[cursor].pos_detail_1 === "数"
    ) {
      const numTok = rawTokens[cursor];
      surface += numTok.surface_form;
      readingHiragana += readingOf(numTok);
      basicForm = surface;
      cursor += 1;
    }

    // 4. Number + Counter suffix (e.g., 五 + 日 -> 五日, 七 + 時 -> 七時, 3 + 人 -> 3人)
    if (pos === "名詞" && posDetail === "数") {
      while (
        cursor < rawTokens.length &&
        !isBoundaryFeature(rawTokens[cursor]) &&
        rawTokens[cursor].pos === "名詞" &&
        (rawTokens[cursor].pos_detail_1 === "接尾" || rawTokens[cursor].pos_detail_1 === "数")
      ) {
        const nxt = rawTokens[cursor];
        surface += nxt.surface_form;
        readingHiragana += readingOf(nxt);
        basicForm = surface;
        cursor += 1;
      }
    }

    // 5. Suru-verb stem (e.g., 勉強 + し + て + い + ます -> 勉強しています, basicForm = 勉強する)
    if (pos === "名詞" && posDetail === "サ変接続" && cursor < rawTokens.length) {
      const next = rawTokens[cursor];
      if (
        !isBoundaryFeature(next) &&
        next.pos === "動詞" &&
        (basicOf(next) === "する" || basicOf(next) === "できる")
      ) {
        basicForm = `${basicForm}${basicOf(next)}`;
        surface += next.surface_form;
        readingHiragana += readingOf(next);
        pos = "動詞";
        posDetail = "サ変複合";
        cursor += 1;
      }
    }

    // 6. Copula negative / polite chains: じゃありません, ではありません, でした, ありません
    if (
      (surface === "じゃ" || surface === "で") &&
      (pos === "助詞" || pos === "助動詞")
    ) {
      // Handle じゃ + ありません(でした) or で + は + ありません(でした)
      let lookIdx = cursor;
      let tempSurface = surface;
      let tempReading = readingHiragana;
      if (
        surface === "で" &&
        lookIdx < rawTokens.length &&
        rawTokens[lookIdx].surface_form === "は"
      ) {
        tempSurface += "は";
        tempReading += "は";
        lookIdx += 1;
      }
      if (
        lookIdx < rawTokens.length &&
        !isBoundaryFeature(rawTokens[lookIdx]) &&
        (basicOf(rawTokens[lookIdx]) === "ある" ||
          rawTokens[lookIdx].surface_form === "ない")
      ) {
        while (
          lookIdx < rawTokens.length &&
          !isBoundaryFeature(rawTokens[lookIdx]) &&
          (rawTokens[lookIdx].pos === "助動詞" ||
            (rawTokens[lookIdx].pos === "動詞" && basicOf(rawTokens[lookIdx]) === "ある"))
        ) {
          tempSurface += rawTokens[lookIdx].surface_form;
          tempReading += readingOf(rawTokens[lookIdx]);
          lookIdx += 1;
        }
        surface = tempSurface;
        readingHiragana = tempReading;
        basicForm = tempSurface.startsWith("じゃ") ? "じゃありません" : "ではありません";
        pos = "助動詞";
        cursor = lookIdx;
      }
    } else if (pos === "助動詞") {
      // Consecutive auxiliary endings like でし + た -> でした, あり + ませ + ん -> ありません
      while (
        cursor < rawTokens.length &&
        !isBoundaryFeature(rawTokens[cursor]) &&
        rawTokens[cursor].pos === "助動詞"
      ) {
        const nxt = rawTokens[cursor];
        surface += nxt.surface_form;
        readingHiragana += readingOf(nxt);
        cursor += 1;
      }
      if (surface === "でした") basicForm = "です";
      if (surface.startsWith("ありませ")) basicForm = "じゃありません";
    }

    // 7. Predicate conjugation chain (Verb / Adj / Na-Adj + Auxiliaries + て/で + Helper Verbs)
    const canAttachPredicateChain =
      pos === "動詞" ||
      pos === "形容詞" ||
      (pos === "名詞" && posDetail === "形容動詞語幹");

    if (canAttachPredicateChain) {
      while (cursor < rawTokens.length) {
        const nxt = rawTokens[cursor];
        if (isBoundaryFeature(nxt)) break;

        if (nxt.pos === "助動詞") {
          surface += nxt.surface_form;
          readingHiragana += readingOf(nxt);
          cursor += 1;
          continue;
        }

        if (
          nxt.pos === "助詞" &&
          nxt.pos_detail_1 === "接続助詞" &&
          (nxt.surface_form === "て" ||
            nxt.surface_form === "で" ||
            nxt.surface_form === "ば")
        ) {
          surface += nxt.surface_form;
          readingHiragana += readingOf(nxt);
          cursor += 1;

          if (cursor < rawTokens.length && !isBoundaryFeature(rawTokens[cursor])) {
            const afterTe = rawTokens[cursor];
            if (
              afterTe.pos === "動詞" &&
              afterTe.pos_detail_1 === "非自立" &&
              HELPER_VERBS.has(basicOf(afterTe)) &&
              basicOf(afterTe) !== "くださる"
            ) {
              surface += afterTe.surface_form;
              readingHiragana += readingOf(afterTe);
              cursor += 1;
              continue;
            }
          }
          continue;
        }

        if (nxt.pos === "形容詞" && nxt.pos_detail_1 === "非自立") {
          surface += nxt.surface_form;
          readingHiragana += readingOf(nxt);
          cursor += 1;
          continue;
        }

        if (
          nxt.pos === "助詞" &&
          nxt.surface_form === "は" &&
          (surface.endsWith("で") || surface.endsWith("じゃ")) &&
          cursor + 1 < rawTokens.length &&
          !isBoundaryFeature(rawTokens[cursor + 1]) &&
          (basicOf(rawTokens[cursor + 1]) === "ある" ||
            basicOf(rawTokens[cursor + 1]) === "ない")
        ) {
          surface += nxt.surface_form + rawTokens[cursor + 1].surface_form;
          readingHiragana += readingOf(nxt) + readingOf(rawTokens[cursor + 1]);
          cursor += 2;
          continue;
        }

        break;
      }
    }

    const isContentWord =
      pos === "名詞" ||
      pos === "動詞" ||
      pos === "形容詞" ||
      pos === "副詞" ||
      pos === "感動詞";

    merged.push({
      surface,
      basicForm,
      readingHiragana,
      pos,
      posDetail,
      hasKanji: KANJI_REGEX.test(surface),
      isContentWord,
    });

    i = cursor;
  }

  return merged;
}

/**
 * Converts merged Kuromoji tokens into 3-6 natural phrase chunks (bunsetsu) for Sentence Builder drills.
 * Never splits kanji words, conjugated predicates, or copulas (です/じゃありません) mid-word.
 */
export function chunkTokensForSentenceBuilder(mergedTokens: TokenizedWord[]): string[] {
  const phrases: string[] = [];

  for (const tok of mergedTokens) {
    const s = tok.surface;
    if (!s) continue;

    // Trim leading/trailing pure whitespace tokens
    if (/^\s+$/.test(s)) continue;

    const isTrailingGrammar =
      tok.pos === "助詞" ||
      tok.pos === "記号" ||
      (tok.pos === "名詞" && tok.posDetail === "接尾") ||
      (tok.pos === "名詞" && tok.posDetail === "非自立" && (s === "の" || s === "ん")) ||
      tok.surface === "か" ||
      tok.surface === "ね" ||
      tok.surface === "よ";

    // Attach nominalizer `ん` onto following copula (`んです`, `んですが`) when feasible
    if (
      phrases.length > 0 &&
      phrases[phrases.length - 1].endsWith("ん") &&
      (tok.pos === "助動詞" || tok.pos === "助詞")
    ) {
      phrases[phrases.length - 1] += s;
      continue;
    }

    // Punctuation, particles, suffixes, or trailing の/ん attach cleanly onto previous phrase
    if (phrases.length > 0 && isTrailingGrammar) {
      phrases[phrases.length - 1] += s;
      continue;
    }

    // Copulas (です / でした / じゃありません) stand cleanly on short sentences or attach cleanly on long ones
    if (
      phrases.length > 0 &&
      tok.pos === "助動詞" &&
      s !== "です" &&
      s !== "でした" &&
      s !== "じゃありません" &&
      s !== "ではありません"
    ) {
      phrases[phrases.length - 1] += s;
      continue;
    }

    phrases.push(s);
  }

  // Re-attach isolated trailing copula if phrases > 5 so tile count stays crisp (3-6 tiles)
  while (phrases.length > 6) {
    let minIdx = 0;
    let minLen = Number.POSITIVE_INFINITY;
    for (let idx = 0; idx < phrases.length - 1; idx++) {
      const len = phrases[idx].length + phrases[idx + 1].length;
      if (len < minLen) {
        minLen = len;
        minIdx = idx;
      }
    }
    phrases.splice(minIdx, 2, phrases[minIdx] + phrases[minIdx + 1]);
  }

  return phrases;
}

/** Strips JLPT highlight markers like 【 and 】 before sending sentences to MT/TTS. */
export function cleanPromptBrackets(text: string): string {
  return text.replace(/[【】]/g, "").trim();
}
