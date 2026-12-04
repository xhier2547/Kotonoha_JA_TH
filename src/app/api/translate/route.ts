import { findVocabMatch } from "@/lib/vocabLookup";
import { findExactJmdictWord } from "@/lib/openDictServer";
import { cleanPromptBrackets } from "@/lib/japaneseTokenizer";
import { isPlausibleThaiTranslation } from "@/lib/translationSanity";

type TranslationFn = (
  input: string,
  options: { src_lang: string; tgt_lang: string; max_new_tokens: number }
) => Promise<{ translation_text: string } | { translation_text: string }[]>;

const globalForTranslate = globalThis as unknown as {
  __nllbCpuPromise?: Promise<TranslationFn>;
  __jaThCache?: Map<string, string>;
};

function getCache() {
  if (!globalForTranslate.__jaThCache) {
    globalForTranslate.__jaThCache = new Map<string, string>();
  }
  return globalForTranslate.__jaThCache;
}

async function getLocalCpuNllb(): Promise<TranslationFn> {
  if (!globalForTranslate.__nllbCpuPromise) {
    globalForTranslate.__nllbCpuPromise = (async () => {
      const { pipeline } = await import("@huggingface/transformers");
      // Strictly CPU-only lightweight fallback so GPU/VRAM is never stressed
      const pipe = await pipeline(
        "translation",
        "Xenova/nllb-200-distilled-600M",
        { dtype: "q8", device: "cpu" }
      );
      return pipe as unknown as TranslationFn;
    })().catch((err) => {
      globalForTranslate.__nllbCpuPromise = undefined;
      throw err;
    });
  }
  return globalForTranslate.__nllbCpuPromise;
}

function splitSentences(text: string): string[] {
  const parts = text
    .split(/(?<=[。！？\n])/)
    .map((s) => s.trim())
    .filter(Boolean);
  if (parts.length <= 4) return parts;
  return [parts.slice(0, 3).join(""), parts.slice(3).join("")].filter(Boolean);
}

async function callMyMemory(
  text: string,
  langPair: "ja|th" | "ja|en" | "en|th"
): Promise<string | null> {
  const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(
    text
  )}&langpair=${langPair}`;
  const res = await fetch(url, {
    method: "GET",
    signal: AbortSignal.timeout(6000),
  });
  if (!res.ok) return null;
  const json = (await res.json()) as {
    responseStatus?: number;
    responseData?: { translatedText?: string };
  };
  const translated = json?.responseData?.translatedText?.trim();
  if (
    !translated ||
    json?.responseStatus !== 200 ||
    /MYMEMORY WARNING/i.test(translated)
  ) {
    return null;
  }
  return translated;
}

async function translateViaLocalPivot(text: string): Promise<string> {
  const translator = await getLocalCpuNllb();
  const sentences = splitSentences(text);
  const results: string[] = [];

  for (const sentence of sentences) {
    const enOut = await translator(sentence, {
      src_lang: "jpn_Jpan",
      tgt_lang: "eng_Latn",
      max_new_tokens: 72,
    });
    const enText = (Array.isArray(enOut) ? enOut[0] : enOut)?.translation_text?.trim();
    if (!enText) continue;

    const thOut = await translator(enText, {
      src_lang: "eng_Latn",
      tgt_lang: "tha_Thai",
      max_new_tokens: 96,
    });
    const thText = (Array.isArray(thOut) ? thOut[0] : thOut)?.translation_text?.trim();
    if (thText) {
      results.push(thText);
    }
  }

  return results.join(" ").trim();
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      text?: string;
      pos?: string;
      basicForm?: string;
      warmup?: boolean;
    };

    if (body.warmup) {
      return Response.json({ ok: true, ready: true, elapsedMs: 0 });
    }

    const rawText = typeof body.text === "string" ? body.text.trim() : "";
    const text = cleanPromptBrackets(rawText);
    if (!text) {
      return Response.json({ ok: true, translation: "", elapsedMs: 0 });
    }

    const pos = typeof body.pos === "string" ? body.pos : undefined;
    const basicForm =
      typeof body.basicForm === "string" ? cleanPromptBrackets(body.basicForm) : undefined;
    const cacheKey = `v2:${text}|${basicForm ?? ""}|${pos ?? ""}`;

    const cache = getCache();
    const cached = cache.get(cacheKey);
    if (cached) {
      return Response.json({
        ok: true,
        translation: cached,
        engine: "cache",
        elapsedMs: 0,
      });
    }

    const t0 = Date.now();
    const localThaiHit = findVocabMatch(text, basicForm || text, undefined, pos);
    const isGrammarPos =
      pos === "助詞" || pos === "助動詞" || pos === "接続詞" || pos === "記号";
    const jmdictHit = isGrammarPos
      ? null
      : findExactJmdictWord(text, basicForm || text);

    if (localThaiHit && localThaiHit.meaningTh) {
      cache.set(cacheKey, localThaiHit.meaningTh);
      return Response.json({
        ok: true,
        translation: localThaiHit.meaningTh,
        dictEntry: jmdictHit,
        engine: "local-th-dict",
        elapsedMs: Date.now() - t0,
      });
    }

    let translation: string | null = null;
    let engine = "mymemory";

    // Step 1: Try MyMemory ja->th with strict Thai sanity guard
    try {
      const candidate = await callMyMemory(text, "ja|th");
      if (isPlausibleThaiTranslation(text, candidate)) {
        translation = candidate;
      }
    } catch {
      translation = null;
    }

    // Step 2: If single-word ja->th was noisy/rejected and JMdict has clean English,
    // translate primary JMdict gloss en->th (prevents artifacts like 天気 -> "เฝ้าดูแฟ้มName")
    if (!translation && jmdictHit?.meaningEn) {
      try {
        const primaryGloss = jmdictHit.meaningEn.split(";")[0]?.trim() || jmdictHit.meaningEn;
        const enToTh = await callMyMemory(primaryGloss, "en|th");
        if (isPlausibleThaiTranslation(text, enToTh)) {
          engine = "jmdict-en-th";
          translation = `${enToTh} (${primaryGloss})`;
        }
      } catch {
        // ignore
      }
    }

    // Step 3: For multi-character phrases/sentences where ja->th failed, try ja->en->th pivot
    if (!translation && text.length >= 4) {
      try {
        const enPivot = await callMyMemory(text, "ja|en");
        if (enPivot && /[a-zA-Z]{2,}/.test(enPivot)) {
          const thPivot = await callMyMemory(enPivot, "en|th");
          if (isPlausibleThaiTranslation(text, thPivot)) {
            engine = "mymemory-pivot";
            translation = thPivot;
          }
        }
      } catch {
        // ignore
      }
    }

    // Step 4: Offline NLLB pivot (non-Vercel local runtime)
    if (!translation && !process.env.VERCEL) {
      try {
        const nllbCandidate = await translateViaLocalPivot(text);
        if (isPlausibleThaiTranslation(text, nllbCandidate)) {
          engine = "nllb-cpu-pivot";
          translation = nllbCandidate;
        }
      } catch {
        // ignore
      }
    }

    // Step 5: Cleanly labeled English JMdict fallback if all Thai MT failed
    if (!translation && jmdictHit?.meaningEn) {
      engine = "jmdict-en";
      translation = `EN: ${jmdictHit.meaningEn}`;
    }

    if (translation) {
      if (cache.size >= 300) {
        const firstKey = cache.keys().next().value;
        if (firstKey) cache.delete(firstKey);
      }
      cache.set(cacheKey, translation);
    }

    const elapsedMs = Date.now() - t0;
    console.log(`[Translate ${engine}] ms=${elapsedMs} len=${text.length}`);

    return Response.json({
      ok: true,
      translation,
      dictEntry: jmdictHit,
      engine,
      elapsedMs,
    });
  } catch (error) {
    console.error("Translate error:", error);
    return Response.json(
      { ok: false, error: "ไม่สามารถแปลคำศัพท์ได้ในขณะนี้" },
      { status: 500 }
    );
  }
}
