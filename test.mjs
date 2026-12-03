// Tests for the One Emoji entry. Stdlib only. Run: node test.mjs
import { execFileSync } from "node:child_process";
import { readFileSync, existsSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const dir = dirname(fileURLToPath(import.meta.url));
const segmenter = new Intl.Segmenter("en", { granularity: "grapheme" });

let passed = 0;
let failed = 0;
function check(name, ok) {
  if (ok) { passed++; console.log("PASS " + name); }
  else { failed++; console.log("FAIL " + name); }
}

// Exactly one emoji: one grapheme cluster, one code point, no VS16/ZWJ,
// and the single code point has the Emoji property.
function isSingleEmoji(s) {
  if (typeof s !== "string" || s.length === 0) return false;
  if ([...segmenter.segment(s)].length !== 1) return false;
  if ([...s].length !== 1) return false;
  const cp = s.codePointAt(0);
  if (cp === 0xfe0f || cp === 0x200d) return false;
  return /\p{Emoji}/u.test(s);
}

// The bounty gate: UTF-8 text of 1 to 280 characters, not only whitespace.
function gateOk(s) {
  return typeof s === "string" && s.length >= 1 && s.length <= 280 &&
    s.trim().length > 0;
}

// --- 1. Every draft is exactly one emoji, one code point, 4 bytes ---
const drafts = {
  D1: "🩸", D2: "🥶", D3: "💀", D4: "🧊", D5: "🪫",
};
for (const [name, emoji] of Object.entries(drafts)) {
  check(name + " is exactly one emoji", isSingleEmoji(emoji));
  check(name + " is one code point", [...emoji].length === 1);
  check(name + " is 4 bytes UTF-8", Buffer.byteLength(emoji, "utf8") === 4);
  check(name + " passes the 1-280 gate", gateOk(emoji));
  const file = readFileSync(join(dir, "..", "drafts",
    { D1: "d1-blood.txt", D2: "d2-cold.txt", D3: "d3-skull.txt",
      D4: "d4-ice.txt", D5: "d5-battery.txt" }[name]), "utf8");
  check(name + " draft file starts with the emoji",
    file.split("\n")[0] === emoji);
}

// --- 2. main.ts is stdlib-only and writes exactly the candidate ---
const src = readFileSync(join(dir, "main.ts"), "utf8");
check("main.ts has no Function", !src.includes("Function"));
check("main.ts has no require", !src.includes("require"));
check("main.ts has no child_process", !src.includes("child_process"));
check("main.ts imports only node:fs", /from "node:fs"/.test(src) &&
  !/from "node:(?!fs")/.test(src));
check("main.ts has no network", !/fetch\s*\(|node:https?|node:net|node:dgram|WebSocket|XMLHttpRequest/.test(src));
check("main.ts has no env reads", !src.includes("process.env"));

// Run main.ts and read what it wrote.
execFileSync(process.execPath, ["main.ts"], { cwd: dir, stdio: "pipe" });
const out = readFileSync("/output/entry.txt", "utf8");
check("output passes the gate", gateOk(out));
check("output is exactly one emoji", isSingleEmoji(out));
check("output is exactly D1", out === drafts.D1);

// --- 3. Edge cases: all rejected by the single-emoji check ---
check("empty rejected", !isSingleEmoji(""));
check("whitespace-only rejected", !isSingleEmoji("   "));
check("two emojis rejected", !isSingleEmoji("🩸🥶"));
check("emoji + text rejected", !isSingleEmoji("🩸 broke"));
check("text-only rejected", !isSingleEmoji("broke"));
check("ZWJ compound rejected", !isSingleEmoji("🧑‍💻"));
check("VS16 sequence rejected", !isSingleEmoji("🕳️"));
check("281-char text fails the gate", !gateOk("x".repeat(281)));
check("280-char text passes the gate", gateOk("x".repeat(280)));

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
