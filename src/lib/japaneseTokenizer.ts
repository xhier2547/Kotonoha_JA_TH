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
 * (complete conjugated predicates, suru-verbs, honorific prefixes, and number+counter units)
 * while preserving exact dictionary `basicForm` on the head word and respecting `【...】` bounds.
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

    // 1. Honorific prefix (お / ご) + Noun (e.g., お願い, ご飯, お茶)
    if (head.pos === "接頭詞" && cursor < rawTokens.length) {
      const next = rawTokens[cursor];
      if (!isBoundaryFeature(next) && next.pos === "名詞") {
        surface += next.surface_form;
        readingHiragana += readingOf(next);
        basicForm = head.surface_form + basicOf(next);
        pos = next.pos;
        posDetail = next.pos_detail_1;
        cursor += 1;
      }
    }

    // 2. Number + Counter suffix (e.g., 五 + 日 -> 五日, 七 + 時 -> 七時, 3 + 人 -> 3人)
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

    // 3. Suru-verb stem (e.g., 勉強 + し + て + い + ます -> 勉強しています, basicForm = 勉強する)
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

    // 4. Predicate conjugation chain (Verb / Adj / Na-Adj + Auxiliaries + て/で + Helper Verbs)
    const canAttachPredicateChain =
      pos === "動詞" ||
      pos === "形容詞" ||
      (pos === "名詞" && posDetail === "形容動詞語幹");

    if (canAttachPredicateChain) {
      while (cursor < rawTokens.length) {
        const nxt = rawTokens[cursor];
        if (isBoundaryFeature(nxt)) break;

        // Auxiliary verbs: ます, た, だ, ない, です, たい, られる, させる, ん
        if (nxt.pos === "助動詞") {
          surface += nxt.surface_form;
          readingHiragana += readingOf(nxt);
          cursor += 1;
          continue;
        }

        // Conjugation connectors: て, で, ば (only when attached directly to predicate)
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

          // After て/で, attach helper verbs like います / おきます / みました / しまいます (unless it's ください which can stand as request or stay clean)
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

        // Auxiliary negation/desiderative adjectives like ない / たい / ほしい
        if (nxt.pos === "形容詞" && nxt.pos_detail_1 === "非自立") {
          surface += nxt.surface_form;
          readingHiragana += readingOf(nxt);
          cursor += 1;
          continue;
        }

        // Negative copula particle は inside ではない / ではありません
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

/** Strips JLPT highlight markers like 【 and 】 before sending sentences to MT/TTS. */
export function cleanPromptBrackets(text: string): string {
  return text.replace(/[【】]/g, "").trim();
}
