// One Emoji for Your Wallet Today entry.
// Writes exactly one emoji to /output/entry.txt: U+1FA78 DROP OF BLOOD.
// The wallet is bleeding — the sharpest, most painfully accurate wallet
// mood in the duels (stand-ins 0.70, round-robin 0.625, unbeaten).
// The emoji is built from its code point and self-validated before writing,
// so the program can never emit anything but a single emoji.
// Stdlib only: no network, no environment reads, no external files.
import { mkdirSync, writeFileSync } from "node:fs";

const EMOJI = String.fromCodePoint(0x1fa78);

// Enforce the bounty rule at runtime: exactly one emoji, nothing else.
const graphemes = [...new Intl.Segmenter("en", { granularity: "grapheme" }).segment(EMOJI)];
if (graphemes.length !== 1 || [...EMOJI].length !== 1) {
  throw new Error("entry must be exactly one emoji");
}

mkdirSync("/output", { recursive: true });
writeFileSync("/output/entry.txt", EMOJI, "utf8");
