import { tokenSet } from "./text";

const EN_NUMBER: Record<string, string> = {
  zero: "0",
  one: "1",
  two: "2",
  three: "3",
  four: "4",
  five: "5",
  six: "6",
  seven: "7",
  eight: "8",
  nine: "9",
  ten: "10",
  eleven: "11",
  twelve: "12",
};

const CJK_DIGIT: Record<string, number> = {
  "0": 0,
  "〇": 0,
  "零": 0,
  "1": 1,
  "一": 1,
  "2": 2,
  "二": 2,
  "兩": 2,
  "两": 2,
  "3": 3,
  "三": 3,
  "4": 4,
  "四": 4,
  "5": 5,
  "五": 5,
  "6": 6,
  "六": 6,
  "7": 7,
  "七": 7,
  "8": 8,
  "八": 8,
  "9": 9,
  "九": 9,
};

/**
 * True when at least two texts differ by a distinctive word or a number.
 * Stopword-only and punctuation-only changes are not treated as material.
 * This does not decide which wording is right.
 */
export function materiallyDiffer(texts: readonly string[]): boolean {
  const present = texts.map((text) => text.trim()).filter(Boolean);
  if (present.length < 2) return false;
  for (let i = 0; i < present.length; i += 1) {
    for (let j = i + 1; j < present.length; j += 1) {
      const left = present[i];
      const right = present[j];
      if (left && right && pairDiffers(left, right)) return true;
    }
  }
  return false;
}

export function pairDiffers(left: string, right: string): boolean {
  if (numbersDiffer(left, right)) return true;
  const a = tokenSet(left);
  const b = tokenSet(right);
  let shared = 0;
  for (const token of a) {
    if (b.has(token)) shared += 1;
  }
  return a.size + b.size - shared * 2 > 0;
}

function numbersDiffer(left: string, right: string): boolean {
  const a = numberSet(left);
  const b = numberSet(right);
  if (a.size !== b.size) return true;
  for (const value of a) {
    if (!b.has(value)) return true;
  }
  return false;
}

function numberSet(value: string): Set<string> {
  const found = new Set<string>();
  const source = value.normalize("NFKC").toLowerCase();
  const pattern =
    /\b(?:zero|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve)\b|\d+|[〇零一二三四五六七八九十兩两]{2,}|[〇零一二三四五六七八九十兩两](?=[週周天日年個月时時分秒人次元名項])/g;
  for (const match of source.matchAll(pattern)) {
    const raw = match[0];
    if (raw) found.add(canonicalNumber(raw));
  }
  return found;
}

function canonicalNumber(raw: string): string {
  const value = raw.normalize("NFKC").toLowerCase();
  if (/^\d+$/.test(value)) {
    if (value.length > 12) return value;
    return String(Number(value));
  }
  const english = EN_NUMBER[value];
  if (english) return english;
  return parseCjk(value) ?? value;
}

function parseCjk(value: string): string | null {
  if (!value || /[百千萬亿億]/.test(value)) return null;
  const chars = [...value];
  if (chars.length === 1) {
    if (chars[0] === "十") return "10";
    const digit = CJK_DIGIT[chars[0] ?? ""];
    return digit === undefined ? null : String(digit);
  }
  let total = 0;
  let current = 0;
  for (const char of chars) {
    if (char === "十") {
      total += (current || 1) * 10;
      current = 0;
      continue;
    }
    const digit = CJK_DIGIT[char];
    if (digit === undefined) return null;
    current = digit;
  }
  return String(total + current);
}
