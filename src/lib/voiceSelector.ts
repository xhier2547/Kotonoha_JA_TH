import type { SpeakerGender } from "@/lib/dialogueParser";

export interface VoiceLike {
  name: string;
  lang: string;
  localService?: boolean;
}

const NATURAL_NEURAL_RE = /\b(online\s*\(natural\)|natural|neural)\b/i;
const GOOGLE_VOICE_RE = /\bgoogle\b/i;
const LEGACY_ROBOTIC_RE = /\b(haruka|ayumi|ichiro|sayaka|desktop|espeak)\b/i;
const PREMIUM_APPLE_RE = /\b(kyoko|otoya|hattori|o-ren)\b/i;
const PREFERRED_FEMALE_RE = /(nanami|aoi|mayu|shiori|kyoko|o-ren|google)/i;
const PREFERRED_MALE_RE = /(keita|daichi|naoki|otoya|hattori|ichiro)/i;

/**
 * Scores a Japanese SpeechSynthesisVoice by naturalness so neural cloud voices
 * (e.g. Microsoft Nanami Online (Natural), Google 日本語) always beat legacy
 * robotic SAPI5 desktop voices (e.g. Microsoft Haruka Desktop).
 */
export function scoreJapaneseVoice(v: VoiceLike): number {
  let score = 0;
  const name = v.name || "";

  if (NATURAL_NEURAL_RE.test(name)) score += 1000;
  if (GOOGLE_VOICE_RE.test(name)) score += 850;
  if (v.localService === false) score += 300;
  if (/nanami/i.test(name)) score += 160;
  else if (/keita|aoi|daichi|shiori|mayu|naoki/i.test(name)) score += 150;
  if (PREMIUM_APPLE_RE.test(name)) score += 120;
  if (/ja[-_]jp/i.test(v.lang)) score += 20;

  if (LEGACY_ROBOTIC_RE.test(name)) {
    score -= 500;
  }

  return score;
}

export function isNaturalJapaneseVoice(v: VoiceLike): boolean {
  const name = v.name || "";
  if (LEGACY_ROBOTIC_RE.test(name)) return false;
  return (
    NATURAL_NEURAL_RE.test(name) ||
    GOOGLE_VOICE_RE.test(name) ||
    v.localService === false ||
    PREMIUM_APPLE_RE.test(name)
  );
}

export function sortJapaneseVoices<T extends VoiceLike>(voices: T[]): T[] {
  return [...voices].sort((a, b) => scoreJapaneseVoice(b) - scoreJapaneseVoice(a));
}

export function pickBestJapaneseVoice<T extends VoiceLike>(
  voices: T[],
  preferredVoiceName?: string
): T | undefined {
  if (voices.length === 0) return undefined;
  if (preferredVoiceName) {
    const exact = voices.find((v) => v.name === preferredVoiceName);
    if (exact) return exact;
  }
  return sortJapaneseVoices(voices)[0];
}

export function pickJapaneseDialogueVoice<T extends VoiceLike>(
  voices: T[],
  gender: SpeakerGender,
  preferredVoiceName?: string
): { voice?: T; pitch: number } {
  if (voices.length === 0) {
    return { pitch: gender === "female" ? 1.08 : gender === "male" ? 0.92 : 1.0 };
  }

  const ranked = sortJapaneseVoices(voices);
  const femaleVoice =
    ranked.find((v) => PREFERRED_FEMALE_RE.test(v.name) && !LEGACY_ROBOTIC_RE.test(v.name)) ||
    ranked.find((v) => PREFERRED_FEMALE_RE.test(v.name));
  const maleVoice =
    ranked.find((v) => PREFERRED_MALE_RE.test(v.name) && !LEGACY_ROBOTIC_RE.test(v.name)) ||
    ranked.find((v) => PREFERRED_MALE_RE.test(v.name));

  if (gender === "female") {
    const picked = femaleVoice || ranked[0];
    return {
      voice: picked,
      // Keep natural neural prosody at pitch 1.0 when a real female voice exists
      pitch: femaleVoice ? 1.0 : 1.1,
    };
  }

  if (gender === "male") {
    const fallbackSecond =
      ranked.find((v) => v !== ranked[0] && isNaturalJapaneseVoice(v)) || ranked[0];
    const picked = maleVoice || fallbackSecond;
    return {
      voice: picked,
      pitch: maleVoice ? 1.0 : 0.88,
    };
  }

  return {
    voice: pickBestJapaneseVoice(ranked, preferredVoiceName),
    pitch: 1.0,
  };
}
