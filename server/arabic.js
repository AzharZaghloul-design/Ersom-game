"use strict";

const TASHKEEL_REGEX = /[\u064B-\u065F\u0670\u06D6-\u06ED]/g;
const TATWEEL_REGEX = /\u0640/g;

/**
 * Normalize Arabic text according to game matching rules:
 * - trim spaces & collapse repeated whitespace
 * - remove tashkeel (diacritics)
 * - remove tatweel (kashida)
 * - normalize أ/إ/آ -> ا, ة -> ه, ى -> ي
 */
function normalizeArabic(text) {
  if (typeof text !== "string") return "";
  return text
    .trim()
    .replace(/\s+/g, " ")
    .replace(TASHKEEL_REGEX, "")
    .replace(TATWEEL_REGEX, "")
    .replace(/[أإآ]/g, "ا")
    .replace(/ة/g, "ه")
    .replace(/ى/g, "ي");
}

/**
 * Optionally remove leading definite article "ال" from normalized Arabic text.
 * Only strips "ال" if at least 2 characters remain so short words like "ال" aren't emptied.
 */
function stripAlPrefix(normalized) {
  if (normalized.startsWith("ال") && normalized.length > 3) {
    return normalized.slice(2);
  }
  return normalized;
}

/**
 * Standard Levenshtein edit distance between two strings.
 */
function levenshteinDistance(a, b) {
  if (a === b) return 0;
  if (a.length === 0) return b.length;
  if (b.length === 0) return a.length;

  const prev = new Array(b.length + 1);
  const curr = new Array(b.length + 1);

  for (let j = 0; j <= b.length; j++) {
    prev[j] = j;
  }

  for (let i = 1; i <= a.length; i++) {
    curr[0] = i;
    const ca = a.charCodeAt(i - 1);
    for (let j = 1; j <= b.length; j++) {
      const cost = ca === b.charCodeAt(j - 1) ? 0 : 1;
      curr[j] = Math.min(
        prev[j] + 1,
        curr[j - 1] + 1,
        prev[j - 1] + cost
      );
    }
    for (let j = 0; j <= b.length; j++) {
      prev[j] = curr[j];
    }
  }

  return prev[b.length];
}

/**
 * Compare a player's guess against the secret word.
 * Returns:
 * - "exact" if normalized strings match (with optional leading "ال")
 * - "close" if edit distance === 1 (with optional leading "ال")
 * - "miss" otherwise
 */
function evaluateGuess(guess, secretWord) {
  const normGuess = normalizeArabic(guess);
  const normSecret = normalizeArabic(secretWord);

  if (!normGuess || !normSecret) return "miss";

  const guessVariants = [normGuess];
  const strippedGuess = stripAlPrefix(normGuess);
  if (strippedGuess !== normGuess) guessVariants.push(strippedGuess);

  const secretVariants = [normSecret];
  const strippedSecret = stripAlPrefix(normSecret);
  if (strippedSecret !== normSecret) secretVariants.push(strippedSecret);

  for (const gv of guessVariants) {
    for (const sv of secretVariants) {
      if (gv === sv) return "exact";
    }
  }

  let minDist = Infinity;
  for (const gv of guessVariants) {
    for (const sv of secretVariants) {
      const d = levenshteinDistance(gv, sv);
      if (d < minDist) minDist = d;
    }
  }

  if (minDist === 1) return "close";
  return "miss";
}

/**
 * Normalize player nickname for uniqueness comparison.
 */
function normalizeNicknameKey(name) {
  return normalizeArabic(name).toLowerCase();
}

/**
 * Validate nickname length (2..12 visible trimmed characters).
 */
function validateNickname(name) {
  if (typeof name !== "string") {
    return { valid: false, error: "يرجى إدخال اسم صحيح" };
  }
  const trimmed = name.trim().replace(/\s+/g, " ");
  const len = Array.from(trimmed).length;
  if (len < 2 || len > 12) {
    return { valid: false, error: "يجب أن يكون الاسم بين حرفين و١٢ حرفاً" };
  }
  return { valid: true, nickname: trimmed };
}

/**
 * Build a hint display string for the secret word given revealed character indices.
 * Spaces are preserved; unrevealed letters are shown as "_".
 */
function buildHintMask(word, revealedIndices) {
  const chars = Array.from(word);
  const revealedSet = new Set(revealedIndices);
  let letterCount = 0;

  const maskedChars = chars.map((ch, idx) => {
    if (ch === " ") return " ";
    letterCount++;
    return revealedSet.has(idx) ? ch : "_";
  });

  return {
    mask: maskedChars.join(" "),
    rawChars: maskedChars,
    letterCount,
  };
}

/**
 * Pick one unrevealed letter index while guaranteeing the full word is NEVER revealed.
 * Returns null if revealing another letter would expose the entire word.
 */
function pickNextHintIndex(word, alreadyRevealedIndices) {
  const chars = Array.from(word);
  const revealedSet = new Set(alreadyRevealedIndices);
  const unrevealedLetterIndices = [];

  for (let i = 0; i < chars.length; i++) {
    if (chars[i] !== " " && !revealedSet.has(i)) {
      unrevealedLetterIndices.push(i);
    }
  }

  // Never reveal the full word: at least 1 letter must remain hidden after revealing.
  if (unrevealedLetterIndices.length <= 1) {
    return null;
  }

  const pick = Math.floor(Math.random() * unrevealedLetterIndices.length);
  return unrevealedLetterIndices[pick];
}

module.exports = {
  normalizeArabic,
  stripAlPrefix,
  levenshteinDistance,
  evaluateGuess,
  normalizeNicknameKey,
  validateNickname,
  buildHintMask,
  pickNextHintIndex,
};
