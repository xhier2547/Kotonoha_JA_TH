import path from "node:path";
import kuromoji from "kuromoji";
import { mergeKuromojiFeatures } from "@/lib/japaneseTokenizer";
import type { TokenizedWord } from "@/types/learning";

type KuromojiTokenizer = kuromoji.Tokenizer<kuromoji.IpadicFeatures>;

let tokenizerPromise: Promise<KuromojiTokenizer> | null = null;

function getTokenizer(): Promise<KuromojiTokenizer> {
  if (!tokenizerPromise) {
    const dicPath = path.join(process.cwd(), "node_modules", "kuromoji", "dict");
    tokenizerPromise = new Promise((resolve, reject) => {
      kuromoji.builder({ dicPath }).build((err, tokenizer) => {
        if (err) {
          tokenizerPromise = null;
          reject(err);
        } else {
          resolve(tokenizer);
        }
      });
    });
  }
  return tokenizerPromise;
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { text?: string };
    const text = typeof body?.text === "string" ? body.text : "";
    if (!text.trim()) {
      return Response.json({ tokens: [] });
    }

    const tokenizer = await getTokenizer();
    const rawTokens = tokenizer.tokenize(text);
    const tokens: TokenizedWord[] = mergeKuromojiFeatures(rawTokens);

    return Response.json({ tokens });
  } catch (error) {
    console.error("Tokenize error:", error);
    return Response.json(
      { error: "Failed to tokenize Japanese text" },
      { status: 500 }
    );
  }
}
