import {
  parseDialogueTurns,
  type DialogueTurn,
} from "@/lib/dialogueParser";
import { getAppSettings } from "@/lib/db";
import {
  isNaturalJapaneseVoice,
  pickBestJapaneseVoice,
  pickJapaneseDialogueVoice,
  sortJapaneseVoices,
} from "@/lib/voiceSelector";

let activeDialogueSessionId = 0;

export interface JapaneseSpeechCapabilities {
  supported: boolean;
  voiceCount: number;
  hasMultipleVoices: boolean;
  hasNaturalVoice: boolean;
  voiceNames: string[];
}

export function getJapaneseVoices(): SpeechSynthesisVoice[] {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return [];
  const raw = window.speechSynthesis
    .getVoices()
    .filter((v) => v.lang.toLowerCase().startsWith("ja"));
  return sortJapaneseVoices(raw);
}

export function getJapaneseSpeechCapabilities(): JapaneseSpeechCapabilities {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) {
    return {
      supported: false,
      voiceCount: 0,
      hasMultipleVoices: false,
      hasNaturalVoice: false,
      voiceNames: [],
    };
  }
  const voices = getJapaneseVoices();
  return {
    supported: true,
    voiceCount: voices.length,
    hasMultipleVoices: voices.length >= 2,
    hasNaturalVoice: voices.some(isNaturalJapaneseVoice),
    voiceNames: voices.map((v) => v.name),
  };
}

/**
 * Waits briefly for async neural/cloud voices (e.g. Microsoft Nanami Online (Natural)
 * or Google 日本語) even when legacy OS SAPI5 voices are already present at t=0.
 */
export function waitForJapaneseVoices(timeoutMs = 700): Promise<SpeechSynthesisVoice[]> {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) {
    return Promise.resolve([]);
  }
  const immediate = getJapaneseVoices();
  if (immediate.some(isNaturalJapaneseVoice)) {
    return Promise.resolve(immediate);
  }

  return new Promise((resolve) => {
    let settled = false;
    const synth = window.speechSynthesis;
    const finish = () => {
      if (settled) return;
      settled = true;
      synth.removeEventListener?.("voiceschanged", onVoices);
      resolve(getJapaneseVoices());
    };
    const onVoices = () => {
      const updated = getJapaneseVoices();
      if (updated.some(isNaturalJapaneseVoice)) {
        finish();
      }
    };
    synth.addEventListener?.("voiceschanged", onVoices);
    setTimeout(finish, immediate.length > 0 ? Math.min(timeoutMs, 450) : timeoutMs);
  });
}

export function stopSpeaking(): void {
  activeDialogueSessionId += 1;
  if (typeof window !== "undefined" && "speechSynthesis" in window) {
    window.speechSynthesis.cancel();
  }
}

async function resolveSpeechPreferences(options?: {
  rate?: number;
  voiceName?: string;
}): Promise<{ rate: number; voiceName?: string }> {
  if (options?.rate !== undefined && options?.voiceName !== undefined) {
    return { rate: options.rate, voiceName: options.voiceName || undefined };
  }
  try {
    const s = await getAppSettings();
    return {
      rate: options?.rate ?? s.speechRate ?? 0.95,
      voiceName: options?.voiceName ?? (s.preferredVoiceName || undefined),
    };
  } catch {
    return { rate: options?.rate ?? 0.95, voiceName: options?.voiceName };
  }
}

function speakSingleUtterance(
  text: string,
  options?: { rate?: number; voice?: SpeechSynthesisVoice; pitch?: number }
): Promise<void> {
  return new Promise((resolve) => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      resolve();
      return;
    }
    const clean = text.trim();
    if (!clean) {
      resolve();
      return;
    }

    const utterance = new SpeechSynthesisUtterance(clean);
    utterance.lang = options?.voice?.lang || "ja-JP";
    utterance.rate = options?.rate ?? 0.95;
    utterance.pitch = options?.pitch ?? 1.0;
    if (options?.voice) {
      utterance.voice = options.voice;
    }
    utterance.onend = () => resolve();
    utterance.onerror = () => resolve();
    window.speechSynthesis.speak(utterance);
  });
}

export async function speakJapanese(
  text: string,
  options?: { rate?: number; voiceName?: string; pitch?: number }
): Promise<void> {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) {
    return;
  }
  stopSpeaking();
  const [voices, prefs] = await Promise.all([
    waitForJapaneseVoices(),
    resolveSpeechPreferences(options),
  ]);
  const voice = pickBestJapaneseVoice(voices, prefs.voiceName);

  return speakSingleUtterance(text, {
    rate: prefs.rate,
    pitch: options?.pitch ?? 1.0,
    voice,
  });
}

/**
 * Plays a multi-turn dialogue script (or array of explicit DialogueTurn items),
 * stripping speaker labels (`男：`, `女：`, etc.) and switching voice/pitch per speaker.
 */
export async function speakJapaneseDialogue(
  scriptOrTurns: string | DialogueTurn[],
  options?: {
    rate?: number;
    voiceName?: string;
    onTurnChange?: (turnIndex: number, turn: DialogueTurn) => void;
    onDone?: () => void;
  }
): Promise<void> {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) {
    return;
  }

  stopSpeaking();
  const mySessionId = activeDialogueSessionId;
  const turns =
    typeof scriptOrTurns === "string" ? parseDialogueTurns(scriptOrTurns) : scriptOrTurns;
  const [voices, prefs] = await Promise.all([
    waitForJapaneseVoices(),
    resolveSpeechPreferences(options),
  ]);

  for (let i = 0; i < turns.length; i++) {
    if (activeDialogueSessionId !== mySessionId) return;
    const turn = turns[i];
    options?.onTurnChange?.(i, turn);
    const { voice, pitch } = pickJapaneseDialogueVoice(
      voices,
      turn.gender,
      prefs.voiceName
    );
    await speakSingleUtterance(turn.text, {
      rate: prefs.rate,
      voice,
      pitch,
    });
    if (activeDialogueSessionId !== mySessionId) return;
    await new Promise((r) => setTimeout(r, 180));
  }

  if (activeDialogueSessionId === mySessionId) {
    options?.onDone?.();
  }
}

export interface SpeechRecognitionHandle {
  stop: () => void;
}

export function isSpeechRecognitionSupported(): boolean {
  if (typeof window === "undefined") return false;
  const w = window as unknown as Record<string, unknown>;
  return Boolean(w.SpeechRecognition || w.webkitSpeechRecognition);
}

export function startJapaneseRecognition(callbacks: {
  onResult: (transcript: string, isFinal: boolean) => void;
  onError?: (message: string) => void;
  onEnd?: () => void;
}): SpeechRecognitionHandle | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as Record<string, unknown>;
  const SpeechRecCtor = (w.SpeechRecognition || w.webkitSpeechRecognition) as
    | (new () => {
        lang: string;
        interimResults: boolean;
        continuous: boolean;
        onresult: ((ev: { results: ArrayLike<ArrayLike<{ transcript: string }> & { isFinal: boolean }> }) => void) | null;
        onerror: ((ev: { error: string }) => void) | null;
        onend: (() => void) | null;
        start: () => void;
        stop: () => void;
      })
    | undefined;

  if (!SpeechRecCtor) {
    callbacks.onError?.("เบราว์เซอร์นี้ยังไม่รองรับ Speech Recognition (แนะนำ Chrome / Edge)");
    return null;
  }

  const recognition = new SpeechRecCtor();
  recognition.lang = "ja-JP";
  recognition.interimResults = true;
  recognition.continuous = false;

  recognition.onresult = (event) => {
    let combined = "";
    let isFinal = false;
    for (let i = 0; i < event.results.length; i++) {
      const res = event.results[i];
      combined += res[0]?.transcript ?? "";
      if (res.isFinal) isFinal = true;
    }
    callbacks.onResult(combined.trim(), isFinal);
  };

  recognition.onerror = (event) => {
    callbacks.onError?.(
      event.error === "not-allowed"
        ? "ไม่ได้รับอนุญาตให้ใช้ไมโครโฟน กรุณากดอนุญาตในเบราว์เซอร์"
        : `เกิดข้อผิดพลาดในการฟังเสียง: ${event.error}`
    );
  };

  recognition.onend = () => {
    callbacks.onEnd?.();
  };

  recognition.start();
  return {
    stop: () => {
      try {
        recognition.stop();
      } catch {
        // ignore if already stopped
      }
    },
  };
}
