const SINGLE_KANA_REGEX = /^[\u3041-\u3096\u30a1-\u30f6ー]$/;
const THAI_CHAR_REGEX = /[\u0e00-\u0e7f]/;
const GARBAGE_MT_PATTERNS = [
  /MYMEMORY/i,
  /QUERY LENGTH LIMIT/i,
  /SELECT LANGUAGE PAIR/i,
  /%[sd]/i,
  /\{0\}/,
  /[\u0e00-\u0e7f](?:Name|File|Path|Key|Value|Error|None|Null)\b/,
  /[a-zA-Z_]{2,}(?:Name|Error|Warning)\b/,
  /\bundefined\b|\bnull\b/i,
  /<\/?[a-z]+>/i,
];

/**
 * Validates that a Thai machine translation result is genuinely usable Thai
 * rather than desktop localization artifacts (e.g. "เฝ้าดูแฟ้มName"), untranslated
 * English/Japanese strings, or raw phonetic transliteration of a single kana particle.
 */
export function isPlausibleThaiTranslation(
  sourceJa: string,
  candidate: string | null | undefined
): candidate is string {
  if (!candidate) return false;
  const trimmed = candidate.trim();
  if (!trimmed) return false;
  if (trimmed === sourceJa.trim()) return false;
  if (!THAI_CHAR_REGEX.test(trimmed)) return false;

  for (const pat of GARBAGE_MT_PATTERNS) {
    if (pat.test(trimmed)) return false;
  }

  // Reject single-kana phonetic transliterations like い -> "อิ" or て -> "เตะ"
  if (SINGLE_KANA_REGEX.test(sourceJa.trim()) && trimmed.length <= 3) {
    return false;
  }

  return true;
}
