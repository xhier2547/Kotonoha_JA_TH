import { MINNA_EXTRA_QUIZZES_PART1 } from "./minnaExtraQuizzesPart1";
import { MINNA_EXTRA_QUIZZES_PART2 } from "./minnaExtraQuizzesPart2";
import type { MinnaQuizQuestion } from "./minnaNoNihongoPart1";

export const MINNA_EXTRA_QUIZZES: Record<number, MinnaQuizQuestion[]> = {
  ...MINNA_EXTRA_QUIZZES_PART1,
  ...MINNA_EXTRA_QUIZZES_PART2,
};

export function getMinnaChapterQuizzes(
  lessonNum: number,
  baseQuizzes: MinnaQuizQuestion[]
): MinnaQuizQuestion[] {
  const extra = MINNA_EXTRA_QUIZZES[lessonNum] ?? [];
  const seen = new Set<string>();
  const combined: MinnaQuizQuestion[] = [];
  for (const q of [...baseQuizzes, ...extra]) {
    const key = `${q.jpBefore}|${q.answer}|${q.jpAfter}`;
    if (!seen.has(key)) {
      seen.add(key);
      combined.push(q);
    }
  }
  return combined;
}
