import type { JlptLevel, VocabEntry } from "@/types/learning";

interface GrammarThaiSpec {
  meaningTh: string;
  meaningEn: string;
  pos: string;
  jlpt: JlptLevel;
  notes?: string;
}

/**
 * Curated Thai meanings for Japanese particles, auxiliaries, and high-frequency words
 * so word inspection never confuses particles (は/て/た/し) with kanji homophones (歯/手/田/市)
 * and avoids noisy statistical MT on core JLPT vocabulary.
 */
export const GRAMMAR_PARTICLES_THAI: Record<string, GrammarThaiSpec> = {
  は: {
    meaningTh: "คำช่วยชี้หัวข้อเรื่อง (ออกเสียงว่า วะ)",
    meaningEn: "topic marker",
    pos: "คำช่วย (助詞)",
    jlpt: "N5",
    notes: "ใช้คั่นหัวข้อที่ต้องการพูดถึงในประโยค",
  },
  が: {
    meaningTh: "คำช่วยชี้ประธาน / สภาพ / ความสามารถ / แต่...",
    meaningEn: "subject marker / but",
    pos: "คำช่วย (助詞)",
    jlpt: "N5",
  },
  を: {
    meaningTh: "คำช่วยชี้กรรมตรงของการกระทำ (ออกเสียงว่า โอะ)",
    meaningEn: "direct object marker",
    pos: "คำช่วย (助詞)",
    jlpt: "N5",
  },
  に: {
    meaningTh: "ที่ (จุดอยู่) / เวลา / ไปยัง / ให้แก่",
    meaningEn: "in / at / on / to (location, time, target)",
    pos: "คำช่วย (助詞)",
    jlpt: "N5",
  },
  で: {
    meaningTh: "ที่ (สถานที่ทำกิจกรรม) / ด้วย (เครื่องมือ/วิธี) / เพราะ",
    meaningEn: "at (action location) / by means of / with",
    pos: "คำช่วย (助詞)",
    jlpt: "N5",
  },
  へ: {
    meaningTh: "ไปยัง / สู่ (ทิศทาง — ออกเสียงว่า เอะ)",
    meaningEn: "toward / to (direction)",
    pos: "คำช่วย (助詞)",
    jlpt: "N5",
  },
  と: {
    meaningTh: "กับ / และ / ว่า (อ้างอิงคำพูด) / เมื่อ...",
    meaningEn: "with / and / quotation marker",
    pos: "คำช่วย (助詞)",
    jlpt: "N5",
  },
  から: {
    meaningTh: "จาก / ตั้งแต่ / เพราะว่า...",
    meaningEn: "from / since / because",
    pos: "คำช่วย (助詞)",
    jlpt: "N5",
  },
  まで: {
    meaningTh: "ถึง / จนถึง / จนกระทั่ง",
    meaningEn: "until / up to / to",
    pos: "คำช่วย (助詞)",
    jlpt: "N5",
  },
  より: {
    meaningTh: "กว่า (ใช้เปรียบเทียบ) / จาก",
    meaningEn: "than / more than / from",
    pos: "คำช่วย (助詞)",
    jlpt: "N5",
  },
  も: {
    meaningTh: "ก็...เช่นกัน / แม้แต่",
    meaningEn: "also / too / even",
    pos: "คำช่วย (助詞)",
    jlpt: "N5",
  },
  の: {
    meaningTh: "ของ (แสดงความเป็นเจ้าของ / ขยายนาม)",
    meaningEn: "possessive / nominalizer ('s / of)",
    pos: "คำช่วย (助詞)",
    jlpt: "N5",
  },
  や: {
    meaningTh: "และ / เช่น ... และ ... (ยกตัวอย่างไม่หมด)",
    meaningEn: "and (non-exhaustive list)",
    pos: "คำช่วย (助詞)",
    jlpt: "N5",
  },
  か: {
    meaningTh: "ไหม / หรือ (ท้ายประโยคคำถาม หรือคำเชื่อม 'หรือ')",
    meaningEn: "question particle / or",
    pos: "คำช่วย (助詞)",
    jlpt: "N5",
  },
  ね: {
    meaningTh: "นะ / ใช่ไหม (แสดงความเห็นพ้องหรือชวนคุย)",
    meaningEn: "right? / isn't it?",
    pos: "คำช่วยท้ายประโยค",
    jlpt: "N5",
  },
  よ: {
    meaningTh: "นะ / ล่ะ (เน้นบอกข้อมูลใหม่ให้ผู้ฟังรู้)",
    meaningEn: "emphasis / informing particle",
    pos: "คำช่วยท้ายประโยค",
    jlpt: "N5",
  },
  て: {
    meaningTh: "รูปเชื่อมกริยา (แล้วก็... / เพื่อขอร้อง / ต่อเนื่อง)",
    meaningEn: "te-form connector",
    pos: "คำช่วยเชื่อม (接続助詞)",
    jlpt: "N5",
  },
  ば: {
    meaningTh: "ถ้าหากว่า... (รูปเงื่อนไข)",
    meaningEn: "if / conditional marker",
    pos: "คำช่วยเงื่อนไข",
    jlpt: "N4",
  },
  たら: {
    meaningTh: "ถ้า... / พอ...แล้วก็",
    meaningEn: "if / when / after",
    pos: "คำช่วยเงื่อนไข",
    jlpt: "N5",
  },
  けれど: {
    meaningTh: "แต่ว่า / ถึงแม้ว่า...",
    meaningEn: "but / however / although",
    pos: "คำเชื่อมประโยค",
    jlpt: "N5",
  },
  けれども: {
    meaningTh: "แต่ว่า / ถึงแม้ว่า... (รูปสุภาพกว่า けれど)",
    meaningEn: "but / however / although",
    pos: "คำเชื่อมประโยค",
    jlpt: "N5",
  },
  ので: {
    meaningTh: "เพราะว่า... เลย... (บอกเหตุผลอย่างนุ่มนวล)",
    meaningEn: "because / since / so",
    pos: "คำช่วยบอกเหตุผล",
    jlpt: "N4",
  },
  のに: {
    meaningTh: "ทั้ง ๆ ที่... แต่กลับ...",
    meaningEn: "even though / despite",
    pos: "คำช่วยขัดแย้ง",
    jlpt: "N4",
  },
  ながら: {
    meaningTh: "ทำ...ไปพลาง...ไปด้วย",
    meaningEn: "while doing",
    pos: "คำช่วยเชื่อมกริยา",
    jlpt: "N4",
  },
  だけ: {
    meaningTh: "เท่านั้น / เพียงแค่",
    meaningEn: "only / just",
    pos: "คำช่วยเน้นขอบเขต",
    jlpt: "N4",
  },
  しか: {
    meaningTh: "เพียงแค่...เท่านั้น (ต้องใช้คู่กับรูปปฏิเสธ)",
    meaningEn: "only / nothing but (with negative)",
    pos: "คำช่วยเน้นขอบเขต",
    jlpt: "N4",
  },
  ばかり: {
    meaningTh: "เอาแต่... / เพิ่งจะ... / ประมาณ...",
    meaningEn: "nothing but / just did / about",
    pos: "คำช่วย",
    jlpt: "N4",
  },
  ほど: {
    meaningTh: "ขนาด... / เท่ากับ... (เปรียบเทียบระดับ)",
    meaningEn: "to the extent that / as much as",
    pos: "คำช่วย",
    jlpt: "N4",
  },
  くらい: {
    meaningTh: "ประมาณ / ราว ๆ / ถึงขนาด",
    meaningEn: "about / approximately / as much as",
    pos: "คำช่วย",
    jlpt: "N5",
  },
  ぐらい: {
    meaningTh: "ประมาณ / ราว ๆ",
    meaningEn: "about / approximately",
    pos: "คำช่วย",
    jlpt: "N5",
  },
  です: {
    meaningTh: "เป็น / คือ / ครับ / ค่ะ (คำลงท้ายรูปสุภาพ)",
    meaningEn: "is / am / are (polite copula)",
    pos: "กริยานุเคราะห์ (助動詞)",
    jlpt: "N5",
  },
  でした: {
    meaningTh: "เคยเป็น / คือ... (รูปอดีตสุภาพของ です)",
    meaningEn: "was / were (polite past copula)",
    pos: "กริยานุเคราะห์ (助動詞)",
    jlpt: "N5",
  },
  じゃありません: {
    meaningTh: "ไม่ใช่ / ไม่ได้เป็น (รูปปฏิเสธสุภาพของ です)",
    meaningEn: "is not / are not (polite negative copula)",
    pos: "กริยานุเคราะห์ (助動詞)",
    jlpt: "N5",
  },
  ではありません: {
    meaningTh: "ไม่ใช่ / ไม่ได้เป็น (รูปปฏิเสธทางการ)",
    meaningEn: "is not / are not (formal negative copula)",
    pos: "กริยานุเคราะห์ (助動詞)",
    jlpt: "N5",
  },
  だ: {
    meaningTh: "เป็น / คือ (รูปธรรมดาของ です)",
    meaningEn: "is / am / are (plain copula)",
    pos: "กริยานุเคราะห์ (助動詞)",
    jlpt: "N5",
  },
  ます: {
    meaningTh: "คำลงท้ายกริยารูปสุภาพ (ปัจจุบัน/อนาคต)",
    meaningEn: "polite verb suffix",
    pos: "กริยานุเคราะห์ (助動詞)",
    jlpt: "N5",
  },
  た: {
    meaningTh: "คำลงท้ายแสดงอดีตกาล (...แล้ว)",
    meaningEn: "past tense marker",
    pos: "กริยานุเคราะห์ (助動詞)",
    jlpt: "N5",
  },
  ない: {
    meaningTh: "ไม่... (รูปปฏิเสธ) / ไม่มี",
    meaningEn: "negative auxiliary / not / there is not",
    pos: "กริยานุเคราะห์ / คุณศัพท์",
    jlpt: "N5",
  },
  たい: {
    meaningTh: "อยากจะ... (บอกความต้องการของผู้พูด)",
    meaningEn: "want to (do)",
    pos: "กริยานุเคราะห์ (助動詞)",
    jlpt: "N5",
  },
  でしょう: {
    meaningTh: "คงจะ... / น่าจะ... (คาดคะเนสุภาพ)",
    meaningEn: "probably / I think / right?",
    pos: "กริยานุเคราะห์",
    jlpt: "N5",
  },
  だろう: {
    meaningTh: "คงจะ... (คาดคะเนรูปธรรมดา)",
    meaningEn: "probably / I suppose",
    pos: "กริยานุเคราะห์",
    jlpt: "N4",
  },
};

/**
 * High-frequency core JLPT N5-N3 words with exact Thai glosses so common words
 * never rely on erratic statistical MT outputs.
 */
export const CORE_JLPT_THAI_GLOSSARY: Record<
  string,
  { reading: string; meaningTh: string; meaningEn: string; jlpt: JlptLevel; pos: string }
> = {
  天気: { reading: "てんき", meaningTh: "อากาศ / สภาพอากาศ", meaningEn: "weather", jlpt: "N5", pos: "คำนาม" },
  友達: { reading: "ともだち", meaningTh: "เพื่อน", meaningEn: "friend", jlpt: "N5", pos: "คำนาม" },
  車: { reading: "くるま", meaningTh: "รถยนต์", meaningEn: "car", jlpt: "N5", pos: "คำนาม" },
  五日: { reading: "いつか", meaningTh: "วันที่ 5 (ของเดือน) / 5 วัน", meaningEn: "5th day of month / 5 days", jlpt: "N5", pos: "คำนาม" },
  新聞: { reading: "しんぶん", meaningTh: "หนังสือพิมพ์", meaningEn: "newspaper", jlpt: "N5", pos: "คำนาม" },
  新しい: { reading: "あたらしい", meaningTh: "ใหม่", meaningEn: "new", jlpt: "N5", pos: "คุณศัพท์-い" },
  起きる: { reading: "おきる", meaningTh: "ตื่นนอน / ลุกขึ้น / เกิดขึ้น", meaningEn: "to wake up / get up", jlpt: "N5", pos: "กริยา" },
  映画: { reading: "えいが", meaningTh: "ภาพยนตร์ / หนัง", meaningEn: "movie", jlpt: "N5", pos: "คำนาม" },
  青い: { reading: "あおい", meaningTh: "สีฟ้า / สีน้ำเงิน / อ่อน (ผลไม้)", meaningEn: "blue", jlpt: "N5", pos: "คุณศัพท์-い" },
  午前: { reading: "ごぜん", meaningTh: "ช่วงเช้า (ก่อนเที่ยง AM)", meaningEn: "morning / AM", jlpt: "N5", pos: "คำนาม" },
  午後: { reading: "ごご", meaningTh: "ช่วงบ่าย (หลังเที่ยง PM)", meaningEn: "afternoon / PM", jlpt: "N5", pos: "คำนาม" },
  今年: { reading: "ことし", meaningTh: "ปีนี้", meaningEn: "this year", jlpt: "N5", pos: "คำนาม" },
  書く: { reading: "かく", meaningTh: "เขียน", meaningEn: "to write", jlpt: "N5", pos: "กริยา" },
  銀行: { reading: "ぎんこう", meaningTh: "ธนาคาร", meaningEn: "bank", jlpt: "N5", pos: "คำนาม" },
  働く: { reading: "はたらく", meaningTh: "ทำงาน", meaningEn: "to work", jlpt: "N5", pos: "กริยา" },
  図書館: { reading: "としょかん", meaningTh: "ห้องสมุด", meaningEn: "library", jlpt: "N5", pos: "คำนาม" },
  電車: { reading: "でんしゃ", meaningTh: "รถไฟ", meaningEn: "train", jlpt: "N5", pos: "คำนาม" },
  駅: { reading: "えき", meaningTh: "สถานีรถไฟ", meaningEn: "train station", jlpt: "N5", pos: "คำนาม" },
  山: { reading: "やま", meaningTh: "ภูเขา", meaningEn: "mountain", jlpt: "N5", pos: "คำนาม" },
  川: { reading: "かわ", meaningTh: "แม่น้ำ", meaningEn: "river", jlpt: "N5", pos: "คำนาม" },
  橋: { reading: "はし", meaningTh: "สะพาน", meaningEn: "bridge", jlpt: "N5", pos: "คำนาม" },
  箸: { reading: "はし", meaningTh: "ตะเกียบ", meaningEn: "chopsticks", jlpt: "N5", pos: "คำนาม" },
  端: { reading: "はし", meaningTh: "ปลาย / ขอบ / ริม", meaningEn: "edge / end / corner", jlpt: "N4", pos: "คำนาม" },
  仕事: { reading: "しごと", meaningTh: "งาน / อาชีพ", meaningEn: "work / job", jlpt: "N5", pos: "คำนาม" },
  時間: { reading: "じかん", meaningTh: "เวลา / ชั่วโมง", meaningEn: "time / hour", jlpt: "N5", pos: "คำนาม" },
  部屋: { reading: "へや", meaningTh: "ห้อง", meaningEn: "room", jlpt: "N5", pos: "คำนาม" },
  会社: { reading: "かいしゃ", meaningTh: "บริษัท", meaningEn: "company", jlpt: "N5", pos: "คำนาม" },
  病院: { reading: "びょういん", meaningTh: "โรงพยาบาล", meaningEn: "hospital", jlpt: "N5", pos: "คำนาม" },
  学校: { reading: "がっこう", meaningTh: "โรงเรียน", meaningEn: "school", jlpt: "N5", pos: "คำนาม" },
  先生: { reading: "せんせい", meaningTh: "ครู / อาจารย์ / คุณหมอ", meaningEn: "teacher", jlpt: "N5", pos: "คำนาม" },
  学生: { reading: "がくせい", meaningTh: "นักเรียน / นักศึกษา", meaningEn: "student", jlpt: "N5", pos: "คำนาม" },
  毎日: { reading: "まいにち", meaningTh: "ทุกวัน", meaningEn: "every day", jlpt: "N5", pos: "คำนาม" },
  毎月: { reading: "まいつき", meaningTh: "ทุกเดือน", meaningEn: "every month", jlpt: "N5", pos: "คำนาม" },
  毎年: { reading: "まいとし", meaningTh: "ทุกปี", meaningEn: "every year", jlpt: "N5", pos: "คำนาม" },
  明日: { reading: "あした", meaningTh: "พรุ่งนี้", meaningEn: "tomorrow", jlpt: "N5", pos: "คำนาม" },
  昨日: { reading: "きのう", meaningTh: "เมื่อวานนี้", meaningEn: "yesterday", jlpt: "N5", pos: "คำนาม" },
  今日: { reading: "きょう", meaningTh: "วันนี้", meaningEn: "today", jlpt: "N5", pos: "คำนาม" },
  勉強する: { reading: "べんきょうする", meaningTh: "เรียน / ศึกษา", meaningEn: "to study", jlpt: "N5", pos: "กริยา-する" },
  約束: { reading: "やくそく", meaningTh: "คำสัญญา / นัดหมาย", meaningEn: "promise / appointment", jlpt: "N4", pos: "คำนาม" },
  都合: { reading: "つごう", meaningTh: "ความสะดวก / เวลาว่าง / สถานการณ์", meaningEn: "convenience / circumstances", jlpt: "N4", pos: "คำนาม" },
  遠慮: { reading: "えんりょ", meaningTh: "ความเกรงใจ / การยับยั้งชั่งใจ", meaningEn: "restraint / hesitation", jlpt: "N4", pos: "คำนาม" },
  経験: { reading: "けいけん", meaningTh: "ประสบการณ์", meaningEn: "experience", jlpt: "N4", pos: "คำนาม" },
  準備: { reading: "じゅんび", meaningTh: "การเตรียมตัว / เตรียมพร้อม", meaningEn: "preparation", jlpt: "N4", pos: "คำนาม" },
  説明する: { reading: "せつめいする", meaningTh: "อธิบาย", meaningEn: "to explain", jlpt: "N4", pos: "กริยา-する" },
  質問: { reading: "しつもん", meaningTh: "คำถาม", meaningEn: "question", jlpt: "N5", pos: "คำนาม" },
  遅刻する: { reading: "ちこくする", meaningTh: "มาสาย / เข้าสาย", meaningEn: "to be late", jlpt: "N4", pos: "กริยา-する" },
  迎える: { reading: "むかえる", meaningTh: "ไปรับ / ต้อนรับ", meaningEn: "to welcome / pick up", jlpt: "N4", pos: "กริยา" },
  賑やか: { reading: "にぎやか", meaningTh: "คึกคัก / มีชีวิตชีวา", meaningEn: "lively / bustling", jlpt: "N5", pos: "คุณศัพท์-な" },
  簡単: { reading: "かんたん", meaningTh: "ง่าย / ไม่ซับซ้อน", meaningEn: "easy / simple", jlpt: "N4", pos: "คุณศัพท์-な" },
  大丈夫: { reading: "だいじょうぶ", meaningTh: "ไม่เป็นไร / ปลอดภัย / โอเค", meaningEn: "okay / all right", jlpt: "N5", pos: "คุณศัพท์-な" },
  くだい: { reading: "ください", meaningTh: "กรุณา... / ขอ...", meaningEn: "please", jlpt: "N5", pos: "สำนวน" },
  くださる: { reading: "くださる", meaningTh: "กรุณา... / มอบให้ (ยกย่องผู้ให้)", meaningEn: "to give / please (honorific)", jlpt: "N4", pos: "กริยา" },
};

export function findGrammarOrCoreThaiEntry(
  surface: string,
  basicForm?: string,
  pos?: string
): VocabEntry | null {
  const candidates = [basicForm, surface].filter((s): s is string => Boolean(s && s.trim()));
  if (candidates.length === 0) return null;

  const isGrammarPos =
    pos === "助詞" ||
    pos === "助動詞" ||
    pos === "接続詞" ||
    pos === "คำช่วย" ||
    pos === "กริยานุเคราะห์";

  for (const key of candidates) {
    const gram = GRAMMAR_PARTICLES_THAI[key];
    if (gram) {
      return {
        id: `grammar-particle-${key}`,
        word: key,
        reading: key,
        pitch: 0,
        pos: gram.pos,
        jlpt: gram.jlpt,
        category: "ไวยากรณ์ & คำช่วย",
        meaningTh: gram.meaningTh,
        meaningEn: gram.meaningEn,
        exampleSentence: "",
        exampleReading: "",
        exampleMeaningTh: "",
        notes: gram.notes,
      };
    }
  }

  // Grammatical particles/auxiliaries should NEVER match kanji nouns below unless matched above
  if (isGrammarPos) {
    return null;
  }

  for (const key of candidates) {
    const core = CORE_JLPT_THAI_GLOSSARY[key];
    if (core) {
      return {
        id: `jlpt-core-${key}`,
        word: key,
        reading: core.reading,
        pitch: 0,
        pos: core.pos,
        jlpt: core.jlpt,
        category: `คำศัพท์สำคัญ ${core.jlpt}`,
        meaningTh: core.meaningTh,
        meaningEn: core.meaningEn,
        exampleSentence: "",
        exampleReading: "",
        exampleMeaningTh: "",
      };
    }
  }

  return null;
}
