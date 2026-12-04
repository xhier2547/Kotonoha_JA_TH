import { MINNA_LESSONS, type MinnaGrammarPoint, type MinnaLesson } from "@/data/minnaNoNihongo";

export interface MinnaSentenceDrill {
  id: string;
  targetTh: string;
  fullJp: string;
  reading: string;
  correctTokens: string[];
  shuffledTokens: string[];
  hintLabel: string;
}

export interface MinnaSituationDrill {
  id: string;
  kind: "dialogue-response" | "vocab-recall";
  promptTh: string;
  contextLineJp?: string;
  answer: string;
  choices: string[];
  explainTh: string;
}

function deterministicShuffle<T>(arr: T[], seedNum: number): T[] {
  const copy = [...arr];
  let s = seedNum + 13;
  for (let i = copy.length - 1; i > 0; i--) {
    s = (s * 1664525 + 1013904223) >>> 0;
    const j = s % (i + 1);
    const tmp = copy[i];
    copy[i] = copy[j];
    copy[j] = tmp;
  }
  // Ensure shuffled order differs from original when length >= 2
  if (copy.length >= 2 && copy.every((v, idx) => v === arr[idx])) {
    const first = copy.shift() as T;
    copy.push(first);
  }
  return copy;
}

/**
 * Splits a Japanese sentence into 3-6 natural phrase tiles (never splitting kanji words mid-stem)
 * for interactive Sentence Builder (並べ替え) practice.
 */
export function segmentSentenceForBuilder(jp: string): string[] {
  const trimmed = jp.trim();
  if (!trimmed) return [];

  // 1. Respect Japanese comma / Japanese-space boundaries while keeping Latin alphanumeric tokens like "JLPT N3" intact
  let chunks = trimmed
    .split(/(?<=、)|(?<![A-Za-z0-9])\s+|\s+(?![A-Za-z0-9])/)
    .map((c) => c.trim())
    .filter(Boolean);

  // 2. If too few chunks, split gently after primary phrase particles when chunk is long
  if (chunks.length < 3) {
    const expanded: string[] = [];
    for (const chunk of chunks) {
      if (chunk.length <= 5) {
        expanded.push(chunk);
        continue;
      }
      const sub = chunk
        .split(/(?<=[はがをにでへもとの、])(?=[^\s。！？])/)
        .map((s) => s.trim())
        .filter(Boolean);
      expanded.push(...sub);
    }
    chunks = expanded;
  }

  // Merge trailing punctuation or tiny 1-char suffix into previous chunk if needed
  const normalized: string[] = [];
  for (const part of chunks) {
    if (
      normalized.length > 0 &&
      (/^[。！？.!?、」]+$/.test(part) || (part.length === 1 && normalized[normalized.length - 1].length <= 6))
    ) {
      normalized[normalized.length - 1] += part;
    } else {
      normalized.push(part);
    }
  }

  // Collapse if too many (>6) tiles by merging shortest neighbors
  while (normalized.length > 6) {
    let minIdx = 0;
    let minLen = Number.POSITIVE_INFINITY;
    for (let i = 0; i < normalized.length - 1; i++) {
      const pairLen = normalized[i].length + normalized[i + 1].length;
      if (pairLen < minLen) {
        minLen = pairLen;
        minIdx = i;
      }
    }
    normalized.splice(minIdx, 2, normalized[minIdx] + normalized[minIdx + 1]);
  }

  return normalized;
}

/**
 * Generates up to 4 interactive Sentence Builder drills from a chapter's verified examples & dialogue.
 */
export function buildMinnaSentenceDrills(lesson: MinnaLesson): MinnaSentenceDrill[] {
  const candidates: { jp: string; reading: string; th: string; hintLabel: string }[] = [];

  for (const gp of lesson.grammarPoints) {
    for (const ex of gp.examples) {
      candidates.push({
        jp: ex.jp,
        reading: ex.reading,
        th: ex.th,
        hintLabel: gp.pattern,
      });
    }
  }

  for (const line of lesson.miniKaiwa) {
    candidates.push({
      jp: line.jp,
      reading: line.reading,
      th: line.th,
      hintLabel: `บทสนทนา (${line.speaker})`,
    });
  }

  const drills: MinnaSentenceDrill[] = [];
  const seen = new Set<string>();

  for (let i = 0; i < candidates.length; i++) {
    const c = candidates[i];
    if (seen.has(c.jp)) continue;
    const tokens = segmentSentenceForBuilder(c.jp);
    if (tokens.length < 3) continue;
    seen.add(c.jp);

    drills.push({
      id: `sb-${lesson.lesson}-${drills.length + 1}`,
      targetTh: c.th,
      fullJp: c.jp,
      reading: c.reading,
      correctTokens: tokens,
      shuffledTokens: deterministicShuffle(tokens, lesson.lesson * 31 + i),
      hintLabel: c.hintLabel,
    });

    if (drills.length >= 4) break;
  }

  return drills;
}

/**
 * Generates practical communication (TH -> JP sentence selection) + chapter vocab recall checks.
 */
export function buildMinnaSituationDrills(lesson: MinnaLesson): MinnaSituationDrill[] {
  const drills: MinnaSituationDrill[] = [];

  // Pool of Japanese example sentences from this & adjacent lessons for realistic distractors
  const neighborLessons = MINNA_LESSONS.filter(
    (l) => Math.abs(l.lesson - lesson.lesson) <= 2
  );
  const allExampleJps = Array.from(
    new Set(
      neighborLessons.flatMap((l) => [
        ...l.grammarPoints.flatMap((g) => g.examples.map((e) => e.jp)),
        ...l.miniKaiwa.map((k) => k.jp),
      ])
    )
  );

  // 1. Production (Thai -> Japanese): up to 2 items from lesson examples / kaiwa
  const prodSources = [
    ...lesson.grammarPoints.flatMap((g) =>
      g.examples.map((ex) => ({
        th: ex.th,
        jp: ex.jp,
        reading: ex.reading,
        pattern: g.pattern,
      }))
    ),
    ...lesson.miniKaiwa.map((k) => ({
      th: k.th,
      jp: k.jp,
      reading: k.reading,
      pattern: `บทสนทนาบทที่ ${lesson.lesson}`,
    })),
  ];

  const pickedProd = prodSources.filter((_, idx) => idx % 2 === 1).slice(0, 2);
  if (pickedProd.length === 0 && prodSources[0]) {
    pickedProd.push(prodSources[0]);
  }

  pickedProd.forEach((src, idx) => {
    const distractors = allExampleJps
      .filter((jp) => jp !== src.jp)
      .slice(idx * 3, idx * 3 + 3);
    if (distractors.length < 3) return;
    drills.push({
      id: `sit-${lesson.lesson}-prod-${idx}`,
      kind: "dialogue-response",
      promptTh: `ต้องการพูดเป็นภาษาญี่ปุ่นว่า "${src.th}" ควรเลือกประโยคใด?`,
      answer: src.jp,
      choices: deterministicShuffle([src.jp, ...distractors], lesson.lesson * 17 + idx),
      explainTh: `โครงสร้าง ${src.pattern}: ${src.jp} (${src.reading})`,
    });
  });

  // 2. Active Vocab Recall: up to 3 items from the chapter's vocab list
  const allMeaningsPool = Array.from(
    new Set(
      neighborLessons.flatMap((l) => l.vocab.map((v) => v.meaningTh))
    )
  );

  const selectedVocab = lesson.vocab.slice(0, 3);
  selectedVocab.forEach((v, idx) => {
    const wrongMeanings = allMeaningsPool
      .filter((m) => m !== v.meaningTh)
      .slice(idx * 3, idx * 3 + 3);
    if (wrongMeanings.length < 3) return;
    drills.push({
      id: `sit-${lesson.lesson}-voc-${idx}`,
      kind: "vocab-recall",
      promptTh: `คำศัพท์บทที่ ${lesson.lesson}: "${v.word}" (${v.reading}) มีความหมายตรงกับข้อใด?`,
      answer: v.meaningTh,
      choices: deterministicShuffle(
        [v.meaningTh, ...wrongMeanings],
        lesson.lesson * 43 + idx
      ),
      explainTh: `${v.word} (${v.reading}) [${v.pos}] = ${v.meaningTh}${v.note ? ` · ${v.note}` : ""}`,
    });
  });

  return drills;
}

/**
 * Generates an actionable exam-solving tactic from a grammar point's structure and Thai pitfalls.
 */
export function deriveExamTacticTh(gp: MinnaGrammarPoint): string {
  return `วิธีเช็กในข้อสอบ: ดูคำเชื่อมหลัก "${gp.structure}" และจับจุดระวัง (${gp.tipForThaiTh})`;
}
