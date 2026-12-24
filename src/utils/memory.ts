/**
 * Memory retrieval and conversation-context resolution.
 *
 * Deliberately pure, synchronous and dependency-free -- same reasoning as
 * src/utils/mood.ts. Retrieval runs on every single chat turn, so it must not
 * cost a model call, must not add measurable latency, and must not be able to
 * fail mid-conversation. Ranking is lexical (token overlap + recency), which is
 * enough at the scale a personal assistant actually stores and keeps the whole
 * thing unit-testable without a DB or an API key.
 *
 * The Supabase round-trip is a separate concern (server/supabaseStore.ts). That
 * layer narrows thousands of rows down to a bounded candidate set with one
 * indexed query; this module picks the handful that actually go into the prompt.
 *
 * Scripts and language: every text helper here has to work on English, Roman
 * Hinglish, Roman Punjabi, Devanagari and Gurmukhi. JS \b is ASCII-\w based, so
 * word-boundary tricks that work on Latin silently fail on Indic text -- token
 * sets are used instead of boundary regexes throughout.
 */

/** The shape retrieval needs. Matches MemoryFact but stays structural so DB rows fit too. */
export interface RetrievableMemory {
  id: string;
  key: string;
  value: string;
  category: string;
  /** ISO or locale date string. Only used for a small recency tiebreak. */
  updatedAt?: string;
}

export interface ScoredMemory {
  memory: RetrievableMemory;
  score: number;
  /** What fired, for tests and debugging. Never sent to the model. */
  reasons: string[];
  /** True when included regardless of score (see PINNED_KEY_HINTS). */
  pinned: boolean;
}

export interface RetrievalResult {
  /** Ranked, already truncated to the top-K budget. */
  selected: ScoredMemory[];
  /** Content tokens from the user's actual message. */
  queryTerms: string[];
  /** Extra tokens borrowed from recent turns to resolve references. */
  expandedTerms: string[];
  /** True when the message needed earlier turns to be searchable at all. */
  usedExpansion: boolean;
  /** True when a pronoun/continuation marker was detected. */
  hasAnaphor: boolean;
  /** True when the user explicitly asked what is stored. */
  isRecallQuery: boolean;
}

/** A natural-language memory command, detected locally as a hint for the model. */
export type MemoryCommand = "remember" | "forget" | "recall" | null;

/* ------------------------------------------------------------------ *
 * Stopwords
 * ------------------------------------------------------------------ */

/**
 * Function words carry no retrieval signal. This list is deliberately
 * multilingual: with an English-only list, "isko fast kaise kare" keeps every
 * token and matches essentially every stored memory, which is worse than
 * matching none. Technical vocabulary (api, backend, deploy, render, gemini)
 * is intentionally absent -- those are exactly the terms worth matching on.
 */
const STOPWORDS = new Set([
  // English
  "a", "an", "the", "is", "are", "am", "was", "were", "be", "been", "being", "do", "does", "did",
  "to", "of", "in", "on", "at", "for", "with", "and", "or", "but", "not", "no", "i", "you", "he",
  "she", "we", "they", "me", "my", "mine", "your", "yours", "him", "her", "them", "us", "it", "its",
  "this", "that", "these", "those", "what", "when", "where", "who", "whom", "how", "why", "which",
  "can", "could", "would", "should", "will", "shall", "may", "might", "must", "have", "has", "had",
  "so", "then", "than", "too", "very", "just", "now", "also", "about", "from", "by", "as", "if",
  "up", "out", "down", "over", "under", "again", "more", "most", "some", "any", "all", "each",
  "both", "few", "much", "many", "such", "only", "own", "same", "other", "please", "tell", "let",
  "ok", "okay", "yes", "yeah", "yep", "nope", "hey", "hi", "hello", "there", "here", "because",
  // Roman Hinglish
  "hai", "hain", "ha", "haan", "haanji", "hun", "hoon", "ho", "hu", "tha", "thi", "the", "thay",
  "raha", "rahi", "rahe", "reha", "rehi", "kar", "karo", "karna", "karne", "karta", "karti",
  "kare", "karu", "karunga", "karke", "kya", "ki", "ka", "ke", "ko", "se", "mein", "par", "pe",
  "aur", "ya", "nahi", "nahin", "nai", "na", "mat", "mera", "meri", "mere", "tera", "teri", "tere",
  "tumhara", "tumhari", "uska", "uski", "unka", "apna", "apni", "main", "mai", "mujhe", "mainu",
  "tu", "tum", "aap", "hum", "woh", "wo", "ye", "yeh", "jo", "koi", "kuch", "kuchh", "sab",
  "bahut", "bohot", "thoda", "zyada", "bas", "bhi", "abhi", "phir", "fir", "yaar", "arre", "arey",
  "acha", "accha", "theek", "thik", "chal", "chalo", "dekh", "bol", "bolo", "bata", "batao",
  "matlab", "waise", "liye", "wala", "wali", "wale", "gaya", "gayi", "gaye", "diya", "dena",
  "lena", "liya", "hota", "hoti", "hote", "hona", "hoga", "hogi", "kaise", "kaisa", "kaun", "kab",
  "kahan", "kyu", "kyun", "kitna", "kitni",
  // Roman Punjabi
  "vi", "te", "da", "di", "de", "nu", "ton", "ne", "ae", "aa", "si", "san", "kive", "kida",
  "kidda", "tussi", "tuhanu", "asi", "ohi", "ehi", "oh", "eh", "changa", "gal", "bilkul", "karda",
  "kardi", "reya", "reyi", "hoya", "hoyi", "dass", "dasso", "veere", "paaji",
  // Devanagari
  "है", "हैं", "हूँ", "हूं", "था", "थी", "थे", "रहा", "रही", "रहे", "कर", "करो", "करना", "करने",
  "क्या", "की", "का", "के", "को", "से", "में", "पर", "और", "या", "नहीं", "ना", "मत", "मेरा",
  "मेरी", "मेरे", "तेरा", "तेरी", "मैं", "मुझे", "तू", "तुम", "आप", "हम", "वो", "वह", "ये", "यह",
  "जो", "कोई", "कुछ", "सब", "बहुत", "थोड़ा", "ज़्यादा", "बस", "तो", "भी", "ही", "अब", "फिर",
  "अभी", "यार", "अच्छा", "ठीक", "चल", "देख", "बोल", "बता", "मतलब", "लिए", "वाला", "गया", "गयी",
  "दिया", "दे", "होना", "होगा", "कैसे", "कौन", "कब", "कहाँ", "क्यों", "कितना",
  // Gurmukhi
  "ਹੈ", "ਹਨ", "ਹਾਂ", "ਸੀ", "ਸਨ", "ਰਿਹਾ", "ਰਹੀ", "ਰਹੇ", "ਕਰ", "ਕਰੋ", "ਕਰਨਾ", "ਕੀ", "ਕਿ",
  "ਦਾ", "ਦੀ", "ਦੇ", "ਨੂੰ", "ਤੋਂ", "ਨੇ", "ਵਿੱਚ", "ਤੇ", "ਅਤੇ", "ਜਾਂ", "ਨਹੀਂ", "ਨਾ", "ਮੇਰਾ",
  "ਮੇਰੀ", "ਮੈਂ", "ਮੈਨੂੰ", "ਤੂੰ", "ਤੁਸੀਂ", "ਅਸੀਂ", "ਉਹ", "ਇਹ", "ਜੋ", "ਕੋਈ", "ਕੁਝ", "ਸਭ",
  "ਬਹੁਤ", "ਥੋੜਾ", "ਬਸ", "ਵੀ", "ਹੁਣ", "ਫਿਰ", "ਯਾਰ", "ਚੰਗਾ", "ਠੀਕ", "ਚਲ", "ਦੇਖ", "ਬੋਲ",
  "ਦੱਸ", "ਮਤਲਬ", "ਵਾਲਾ", "ਗਿਆ", "ਦਿੱਤਾ", "ਕਿਵੇਂ", "ਕੌਣ", "ਕਦੋਂ", "ਕਿੱਥੇ", "ਕਿਉਂ",
]);

/**
 * Pronouns and continuation markers that mean "the thing we were just talking
 * about". Their presence is what triggers query expansion -- without it,
 * "isko fast kaise kare?" has no searchable term and retrieves nothing.
 *
 * contentTokens() strips these as well as stopwords, so they signal that
 * expansion is needed while contributing no search terms of their own. That
 * matters downstream: these tokens become ILIKE patterns in the Supabase
 * candidate filter, and a substring match on "ab" or "next" would drag in rows
 * that have nothing to do with the question.
 */
const ANAPHORS = new Set([
  // Hinglish demonstratives / pronouns
  "isko", "iska", "iski", "iske", "ise", "is", "usko", "uska", "uski", "uske", "use", "us",
  "inko", "inka", "unko", "unka", "ye", "yeh", "wo", "woh", "wahi", "yahi", "wahan", "waha",
  "yahan", "udhar", "idhar", "ohi", "ehi", "oh", "eh",
  // Continuation markers -- "ab next kya karna hai" has no referent word at all
  "ab", "hun", "phir", "fir", "next", "aage", "agla", "then", "after",
  // English
  "it", "this", "that", "these", "those", "same", "there",
  // Devanagari
  "इसको", "इसका", "इसकी", "इसे", "उसको", "उसका", "उसकी", "उसे", "ये", "यह", "वो", "वह", "वही",
  "यही", "वहाँ", "यहाँ", "अब", "फिर", "आगे", "अगला",
  // Gurmukhi
  "ਇਸਨੂੰ", "ਇਸਦਾ", "ਇਸਦੀ", "ਉਸਨੂੰ", "ਉਸਦਾ", "ਉਸਦੀ", "ਇਹ", "ਉਹ", "ਓਹੀ", "ਏਹੀ", "ਹੁਣ",
  "ਫਿਰ", "ਅੱਗੇ", "ਅਗਲਾ", "ਉੱਥੇ", "ਇੱਥੇ",
]);

/**
 * Keys worth sending on every turn regardless of the message. Preferred
 * language changes how the whole reply is written, so leaving it to keyword
 * luck would make Riya switch languages at random. Kept tiny on purpose --
 * this is the one place that bypasses relevance scoring.
 */
const PINNED_KEY_HINTS = ["preferred language", "language preference", "pasand", "bhasha"];

/**
 * Single-word forms of the pinned hints, for the Supabase candidate filter.
 * Split out because PostgREST's `or()` values are comma/space-delimited, so a
 * multi-word pattern can't be passed through safely.
 */
export const PINNED_SEARCH_TERMS = ["language", "bhasha", "pasand"];

/**
 * Categories holding secrets. Never retrieved unless the user's own message
 * clearly reaches for them -- a stored password must not ride along into an
 * unrelated prompt just because a token happened to overlap.
 */
const SENSITIVE_CATEGORIES = new Set(["credential"]);

const CREDENTIAL_CUES = [
  "password", "passcode", "pin", "otp", "token", "api key", "apikey", "secret", "credential",
  "login", "username", "account number", "card number", "cvv", "paasword", "pass",
  "पासवर्ड", "पिन", "ਪਾਸਵਰਡ",
];

/** Phrases that mean "tell me what you have stored". */
const RECALL_CUES = [
  "yaad hai", "yaad h", "yaad", "remember", "recall", "kya pata hai", "what do you know",
  "what do you remember", "tumhe pata", "tujhe pata", "tumhe yaad", "tujhe yaad", "yaad aa",
  "याद है", "याद", "ਯਾਦ ਹੈ", "ਯਾਦ",
];

const REMEMBER_CUES = [
  "remember this", "remember that", "yaad rakh", "yaad rakhna", "note kar", "save kar",
  "याद रखना", "याद रख", "ਯਾਦ ਰੱਖ", "ਯਾਦ ਰੱਖਣਾ", "keep in mind", "don't forget", "dont forget",
];

const FORGET_CUES = [
  "forget that", "forget this", "forget it", "bhool ja", "bhul ja", "hata do", "delete kar",
  "remove kar", "mat yaad rakh", "भूल जा", "हटा दो", "ਭੁੱਲ ਜਾ", "ਹਟਾ ਦੇ", "forget",
];

/* ------------------------------------------------------------------ *
 * Tuning
 * ------------------------------------------------------------------ */

const WEIGHT_KEY = 3;          // a hit on the key is a much stronger signal than one in the body
const WEIGHT_VALUE = 1;
const WEIGHT_BIGRAM = 2;       // "backend project" matching as a pair, not two loose words
const WEIGHT_CATEGORY = 1.5;
const EXPANSION_DAMPING = 0.45; // borrowed context is a hint, never as strong as what they typed
const RECENCY_MAX = 0.5;       // tiebreak only -- must never outrank a real term match
/**
 * Sits between a lone value-token overlap (WEIGHT_VALUE = 1.0, rejected: one
 * loose word in a long sentence means little) and a key hit borrowed from the
 * previous turn (WEIGHT_KEY * EXPANSION_DAMPING = 1.35, accepted). That gap is
 * the point of expansion: "Ab next kya karna hai?" after "Backend deploy kar
 * raha hoon." has no term of its own, and the borrowed "backend" landing on the
 * key of "Backend Project" is exactly the signal worth acting on.
 */
const MIN_SCORE = 1.25;
const TOP_K = 5;
/** Turns of history scanned when expanding a follow-up. */
const EXPANSION_TURNS = 3;

/* ------------------------------------------------------------------ *
 * Text helpers
 * ------------------------------------------------------------------ */

/**
 * Unicode-aware split. Keeps letters/digits/combining marks of any script, drops
 * punctuation.
 *
 * \p{M} is not optional: Devanagari and Gurmukhi vowel signs are combining marks,
 * not letters, so a class of only \p{L}\p{N} tears "इसको" into "इसक" and drops the
 * matra, and "ਹੁਣ" into "ਹ" + "ਣ". Every Hindi/Punjabi stopword and anaphor would
 * then fail to match, which silently disables context detection in exactly the two
 * scripts it matters most for.
 */
export function tokenize(text: string): string[] {
  if (!text) return [];
  return text
    .toLowerCase()
    .split(/[^\p{L}\p{N}\p{M}]+/u)
    .filter(Boolean);
}

/** Tokens worth searching on: stopwords and 1-char noise removed, de-duplicated. */
export function contentTokens(text: string): string[] {
  const out: string[] = [];
  const seen = new Set<string>();
  for (const t of tokenize(text)) {
    if (STOPWORDS.has(t)) continue;
    // A pronoun points at the referent, it isn't one. hasAnaphor() reads the raw
    // tokens, so dropping these here loses no signal.
    if (ANAPHORS.has(t)) continue;
    // Single Latin characters are noise; a lone Devanagari/Gurmukhi glyph can be
    // a real word, so only Latin gets the length filter.
    if (t.length < 2 && /[a-z0-9]/.test(t)) continue;
    if (seen.has(t)) continue;
    seen.add(t);
    out.push(t);
  }
  return out;
}

/** True when the message leans on earlier turns to make sense. */
export function hasAnaphor(text: string): boolean {
  return tokenize(text).some((t) => ANAPHORS.has(t));
}

const containsAny = (haystack: string, needles: string[]) =>
  needles.some((n) => haystack.includes(n));

/** True when the user is asking what Riya has stored, rather than stating a fact. */
export function isRecallQuery(text: string): boolean {
  return containsAny((text || "").toLowerCase(), RECALL_CUES);
}

/**
 * Detects an explicit memory command. Only a hint -- the model still decides the
 * final intent. Order matters: "forget" is checked before "remember" so
 * "forget that I remember X" isn't misread as a save.
 */
export function detectMemoryCommand(text: string): MemoryCommand {
  const lower = (text || "").toLowerCase();
  if (containsAny(lower, FORGET_CUES)) return "forget";
  if (containsAny(lower, REMEMBER_CUES)) return "remember";
  if (containsAny(lower, RECALL_CUES)) return "recall";
  return null;
}

/** True when the message is actually reaching for a secret. */
function wantsCredentials(text: string): boolean {
  return containsAny((text || "").toLowerCase(), CREDENTIAL_CUES);
}

function isPinned(m: RetrievableMemory): boolean {
  const key = (m.key || "").toLowerCase();
  return PINNED_KEY_HINTS.some((h) => key.includes(h));
}

/** Adjacent content-token pairs, for scoring multi-word matches. */
function bigrams(tokens: string[]): string[] {
  const out: string[] = [];
  for (let i = 0; i < tokens.length - 1; i++) out.push(`${tokens[i]} ${tokens[i + 1]}`);
  return out;
}

/** 0..RECENCY_MAX, newer is higher. Unparseable dates score 0 rather than throwing. */
function recencyBoost(updatedAt?: string): number {
  if (!updatedAt) return 0;
  const t = Date.parse(updatedAt);
  if (Number.isNaN(t)) return 0;
  const ageDays = (Date.now() - t) / 86_400_000;
  if (ageDays <= 1) return RECENCY_MAX;
  if (ageDays >= 90) return 0;
  return RECENCY_MAX * (1 - ageDays / 90);
}

/* ------------------------------------------------------------------ *
 * Query building (conversation-context resolution)
 * ------------------------------------------------------------------ */

export interface BuiltQuery {
  direct: string[];
  expanded: string[];
  hasAnaphor: boolean;
  usedExpansion: boolean;
}

/**
 * Turns the current message into something searchable.
 *
 * The hard case is a bare follow-up: "Isko fast kaise kare?" carries no content
 * token at all once stopwords are gone, so scoring it alone retrieves nothing
 * and Riya loses the thread. When the message is short or contains a pronoun,
 * content tokens from the last few user turns are folded in at reduced weight,
 * which is what makes "isko" resolve to whatever "Gemini API slow aa" was about.
 *
 * @param message        The user's current message.
 * @param priorUserTurns Previous user messages, oldest first.
 */
export function buildQuery(message: string, priorUserTurns: string[] = []): BuiltQuery {
  const direct = contentTokens(message);
  const anaphor = hasAnaphor(message);

  // Expand when the message points somewhere else ("isko", "ab next") or is too
  // thin to stand on its own. A long, self-contained message needs no help.
  const needsExpansion = anaphor || direct.length <= 2;
  if (!needsExpansion || priorUserTurns.length === 0) {
    return { direct, expanded: [], hasAnaphor: anaphor, usedExpansion: false };
  }

  const recent = priorUserTurns.slice(-EXPANSION_TURNS);
  const seen = new Set(direct);
  const expanded: string[] = [];
  // Walk newest-first so the nearest referent wins if the budget fills up.
  for (let i = recent.length - 1; i >= 0; i--) {
    for (const t of contentTokens(recent[i])) {
      if (seen.has(t)) continue;
      seen.add(t);
      expanded.push(t);
    }
  }

  return { direct, expanded, hasAnaphor: anaphor, usedExpansion: expanded.length > 0 };
}

/* ------------------------------------------------------------------ *
 * Scoring and selection
 * ------------------------------------------------------------------ */

function scoreOne(
  m: RetrievableMemory,
  directTokens: string[],
  expandedTokens: string[],
  directBigrams: string[]
): { score: number; reasons: string[] } {
  const key = (m.key || "").toLowerCase();
  const value = (m.value || "").toLowerCase();
  const category = (m.category || "").toLowerCase();
  const keyTokens = new Set(tokenize(key));
  const valueTokens = new Set(tokenize(value));

  let score = 0;
  const reasons: string[] = [];

  const applyTokens = (tokens: string[], damping: number, label: string) => {
    for (const t of tokens) {
      if (keyTokens.has(t)) {
        score += WEIGHT_KEY * damping;
        reasons.push(`${label}key:${t}`);
      } else if (valueTokens.has(t)) {
        score += WEIGHT_VALUE * damping;
        reasons.push(`${label}value:${t}`);
      } else if (category === t) {
        score += WEIGHT_CATEGORY * damping;
        reasons.push(`${label}category:${t}`);
      }
    }
  };

  applyTokens(directTokens, 1, "");
  applyTokens(expandedTokens, EXPANSION_DAMPING, "ctx:");

  // Phrase match: "backend project" as a unit beats two unrelated single hits.
  const haystack = `${key} ${value}`;
  for (const bg of directBigrams) {
    if (haystack.includes(bg)) {
      score += WEIGHT_BIGRAM;
      reasons.push(`bigram:${bg}`);
    }
  }

  if (score > 0) {
    const boost = recencyBoost(m.updatedAt);
    if (boost > 0) {
      score += boost;
      reasons.push(`recency:+${boost.toFixed(2)}`);
    }
  }

  return { score, reasons };
}

export interface RetrieveOptions {
  /** Previous user messages, oldest first. Used for reference resolution. */
  priorUserTurns?: string[];
  /** Max memories in the prompt. Defaults to TOP_K. */
  limit?: number;
}

/**
 * Picks the memories worth putting in front of the model for this message.
 *
 * @param message  The user's current message.
 * @param memories Candidate rows (already narrowed by the DB query).
 */
export function retrieveMemories(
  message: string,
  memories: RetrievableMemory[],
  options: RetrieveOptions = {}
): RetrievalResult {
  const { priorUserTurns = [], limit = TOP_K } = options;
  const query = buildQuery(message, priorUserTurns);
  const recall = isRecallQuery(message);
  const allowSensitive = wantsCredentials(message);
  const directBigrams = bigrams(query.direct);

  const scored: ScoredMemory[] = [];
  for (const m of memories || []) {
    if (!m || (!m.key && !m.value)) continue;

    if (SENSITIVE_CATEGORIES.has((m.category || "").toLowerCase()) && !allowSensitive) {
      continue; // secrets stay out of prompts nobody asked to put them in
    }

    const pinned = isPinned(m);
    const { score, reasons } = scoreOne(m, query.direct, query.expanded, directBigrams);

    if (pinned) {
      scored.push({ memory: m, score: score + 100, reasons: [...reasons, "pinned"], pinned: true });
      continue;
    }
    // "What do you remember about X?" is a request to inspect storage, so a weak
    // match is still worth surfacing -- it's better than a false "nothing saved".
    const threshold = recall ? WEIGHT_VALUE : MIN_SCORE;
    if (score >= threshold) scored.push({ memory: m, score, reasons, pinned: false });
  }

  scored.sort((a, b) => b.score - a.score);

  return {
    selected: scored.slice(0, limit),
    queryTerms: query.direct,
    expandedTerms: query.expanded,
    usedExpansion: query.usedExpansion,
    hasAnaphor: query.hasAnaphor,
    isRecallQuery: recall,
  };
}

/* ------------------------------------------------------------------ *
 * Prompt assembly
 * ------------------------------------------------------------------ */

/**
 * Renders the retrieved set for the prompt's existing
 * "LONG-TERM USER FACTS & MEMORIES:" slot.
 *
 * The closing paragraph is the anti-fabrication guard, and it's the reason this
 * returns prose rather than a bare list. Retrieval means the model sees a subset
 * of storage, so "not in this list" has to be stated explicitly as "you don't
 * have it" -- otherwise the model fills the gap by inventing something
 * plausible, which is the exact failure this feature exists to prevent.
 */
export function buildMemoryBlock(result: RetrievalResult): string {
  if (result.selected.length === 0) {
    return `Nothing you have saved is relevant to this message.

You searched everything saved and found nothing about this. So you do NOT know it. If they refer to something as though you should remember it, say plainly and warmly that you don't have it saved, in THEIR language, and ask them to fill you in -- e.g. "mere paas woh detail saved nahi hai 😅 bata de, phir wahi se continue karte hain." Never invent a memory, never imply you remember something you don't, and never mention retrieval, storage or a database.`;
  }

  const lines = result.selected.map((s) => `- ${s.memory.key}: ${s.memory.value}`).join("\n");

  return `${lines}

That list is everything you have saved that relates to this message. Treat it as true and use it naturally, the way a friend recalls something without announcing it. Anything NOT listed there, you do NOT have saved -- say so casually in their language and ask them to remind you, rather than guessing. Never invent or embellish a memory, and never mention retrieval, storage or a database.`;
}

/**
 * A directive for an explicit memory command, or "" when the message isn't one.
 *
 * Returns empty for ordinary chat so the vast majority of turns pay no token
 * cost -- the same optimization moodDirective() makes for confident-neutral.
 *
 * The detection is only a hint. The model still assigns the final intent, which
 * matters because these cue lists can't distinguish "yaad rakhna ki meeting 5
 * baje hai" (a real save) from "yaad hai tune bola tha?" (a question).
 */
export function buildMemoryCommandHint(command: MemoryCommand): string {
  if (!command) return "";

  switch (command) {
    case "remember":
      return `MEMORY COMMAND DETECTED (save): they appear to be asking you to remember something. If it is genuinely a stable, useful fact (a preference, an ongoing project, a routine, how they like things done), set intent to "REMEMBER_FACT" with memoryData.operation "save", a short reusable memoryData.key, and the fact itself in memoryData.value. If it is just passing chatter, or a secret like a password or OTP that they did not clearly ask you to store, keep intent as "CHAT" and do not save. Confirm in one warm line — never read the saved entry back like a form.`;

    case "forget":
      return `MEMORY COMMAND DETECTED (forget): set intent to "FORGET_FACT" and put the fact they want dropped in memoryData.key, worded as closely as possible to how it was saved. Acknowledge in one short line and do not list what else you still know.`;

    case "recall":
      return `MEMORY COMMAND DETECTED (recall): they are asking what you remember. Answer ONLY from the facts listed under LONG-TERM USER FACTS above, in their language, conversationally — not as a list or a data dump. If nothing relevant is listed, say you don't have it saved and ask them to remind you. Set intent to "CHAT".`;
  }
}

/**
 * Serializes memory facts to a pretty-printed JSON string for backup export.
 */
export function serializeMemoriesForBackup(memories: RetrievableMemory[]): string {
  return JSON.stringify(memories || [], null, 2);
}

/**
 * Generates the default timestamped filename for a memory backup export.
 */
export function getMemoryBackupFilename(date: Date = new Date()): string {
  const dateStr = date.toISOString().slice(0, 10);
  return `riya-memory-facts-${dateStr}.json`;
}

export type MemoryCategory = "preference" | "project" | "personal" | "credential" | "general";

export const VALID_MEMORY_CATEGORIES: readonly MemoryCategory[] = [
  "preference",
  "project",
  "personal",
  "credential",
  "general",
] as const;

/**
 * Fast, pure rule-based category classifier.
 * Serves as instantaneous local baseline and server fallback if Gemini is unreachable.
 */
export function heuristicSuggestCategory(key?: string, value?: string): MemoryCategory {
  const combined = `${key || ""} ${value || ""}`.toLowerCase();

  // 1. Credentials / Secrets / Security
  if (
    /\b(api[_\s-]?key|tokens?|secrets?|passwords?|passwd|private[_\s-]?key|bearer|ssh[_\s-]?key|auth|credentials?|logins?|access[_\s-]?token|pin code|license[_\s-]?key)\b/i.test(
      combined
    )
  ) {
    return "credential";
  }

  // 2. Preferences / Habits / Likes / Dislikes
  if (
    /\b(prefer|favorite|favourite|likes?|loves?|hates?|dislikes?|coffee|tea|latte|espresso|drinks?|beverages?|diet|vegan|vegetarian|foods?|dark mode|light mode|font size|theme|morning routine|habits?|music|genre|styles?)\b/i.test(
      combined
    )
  ) {
    return "preference";
  }

  // 3. Projects / Work / Engineering / Tasks
  if (
    /\b(projects?|repos?|repository|github|gitlab|deploys?|deployment|sprints?|roadmap|deadlines?|tasks?|protocols?|bugs?|pr|prs|pull request|features?|milestones?|database|supabase|backend|frontend|android|react|vite|docker|servers?|apis?|architecture|builds?|compile|releases?|v1|v2|q[1-4])\b/i.test(
      combined
    )
  ) {
    return "project";
  }

  // 4. Personal / Family / Relationships / Health / Bio
  if (
    /\b(birthday|born|family|sister|brother|mother|father|mom|dad|wife|husband|daughter|son|partner|cousin|friends?|dogs?|cats?|pets?|home address|lives in|allergic|allergy|allergies|blood group|doctor|hospital|age|anniversary|personal)\b/i.test(
      combined
    )
  ) {
    return "personal";
  }

  return "general";
}

/**
 * Filters an array of memories by search query (keyword or category) and an optional category filter.
 *
 * Supports:
 * - Direct keyword search across key, value, and category name
 * - Category-specific search syntax: `#category`, `category:type`, `cat:type`
 * - Case-insensitive matching
 * - Multi-word / tokenized queries where all tokens match somewhere in the entry
 */
export function filterMemories<T extends { key: string; value: string; category?: any }>(
  memories: T[],
  searchQuery: string = "",
  categoryFilter: string = "all"
): T[] {
  if (!Array.isArray(memories)) return [];

  const rawQuery = (searchQuery || "").trim().toLowerCase();
  const normalizedCategoryFilter = (categoryFilter || "all").trim().toLowerCase();

  // Parse potential category modifier from the search query (e.g. "category:project", "cat:preference", "#personal")
  let queryCategoryConstraint: string | null = null;
  let remainingQuery = rawQuery;

  const categoryPrefixMatch = rawQuery.match(/(?:category|cat):\s*([a-z0-9_-]+)/i);
  if (categoryPrefixMatch) {
    queryCategoryConstraint = categoryPrefixMatch[1].toLowerCase();
    remainingQuery = rawQuery.replace(categoryPrefixMatch[0], "").trim();
  } else if (rawQuery.startsWith("#")) {
    const hashMatch = rawQuery.match(/^#([a-z0-9_-]+)(?:\s+(.*))?$/);
    if (hashMatch) {
      queryCategoryConstraint = hashMatch[1].toLowerCase();
      remainingQuery = (hashMatch[2] || "").trim();
    }
  }

  const queryTokens = remainingQuery.length > 0 ? remainingQuery.split(/\s+/).filter(Boolean) : [];

  return memories.filter((m) => {
    const memCategory = (m.category || "general").toLowerCase();
    const memKey = (m.key || "").toLowerCase();
    const memValue = (m.value || "").toLowerCase();

    // 1. Check category filter constraint (if selected from UI)
    if (normalizedCategoryFilter !== "all" && memCategory !== normalizedCategoryFilter) {
      return false;
    }

    // 2. Check query category constraint (if specified via category: or #)
    if (queryCategoryConstraint && !memCategory.includes(queryCategoryConstraint)) {
      return false;
    }

    // 3. If there are no remaining query tokens, it matches
    if (queryTokens.length === 0) {
      if (rawQuery.length > 0 && !queryCategoryConstraint) {
        return (
          memKey.includes(rawQuery) ||
          memValue.includes(rawQuery) ||
          memCategory.includes(rawQuery)
        );
      }
      return true;
    }

    // 4. All query tokens must match either the key, the value, or the category
    return queryTokens.every(
      (token) =>
        memKey.includes(token) ||
        memValue.includes(token) ||
        memCategory.includes(token)
    );
  });
}

export interface ParsedMemoryItem {
  id?: string;
  key: string;
  value: string;
  category: MemoryCategory;
  createdAt?: string;
  updatedAt?: string;
  expiresAt?: string | null;
  reviewDate?: string | null;
}

export interface MemoryImportResult {
  valid: ParsedMemoryItem[];
  errors: string[];
}

/**
 * Parses and validates memory backup JSON string into strongly-typed fact items.
 */
export function parseMemoriesFromBackup(jsonString: string): MemoryImportResult {
  const result: MemoryImportResult = { valid: [], errors: [] };

  if (!jsonString || typeof jsonString !== "string" || !jsonString.trim()) {
    result.errors.push("Empty or invalid JSON payload");
    return result;
  }

  let parsedData: any;
  try {
    parsedData = JSON.parse(jsonString);
  } catch (err: any) {
    result.errors.push(`Invalid JSON syntax: ${err.message}`);
    return result;
  }

  const rawList: any[] = Array.isArray(parsedData)
    ? parsedData
    : Array.isArray(parsedData?.memories)
    ? parsedData.memories
    : Array.isArray(parsedData?.facts)
    ? parsedData.facts
    : [parsedData];

  if (!rawList.length) {
    result.errors.push("No memory items found in the file");
    return result;
  }

  const seenKeys = new Set<string>();

  for (let idx = 0; idx < rawList.length; idx++) {
    const item = rawList[idx];
    if (!item || typeof item !== "object") {
      result.errors.push(`Item #${idx + 1} is not a valid object`);
      continue;
    }

    const rawKey = typeof item.key === "string" ? item.key.trim() : "";
    const rawVal = typeof item.value === "string" ? item.value.trim() : "";

    if (!rawKey) {
      result.errors.push(`Item #${idx + 1} is missing a required 'key'`);
      continue;
    }
    if (!rawVal) {
      result.errors.push(`Item #${idx + 1} ('${rawKey}') is missing a required 'value'`);
      continue;
    }

    const normalizedKey = rawKey.toLowerCase();
    if (seenKeys.has(normalizedKey)) {
      result.errors.push(`Duplicate key within file: '${rawKey}' (item #${idx + 1})`);
      continue;
    }
    seenKeys.add(normalizedKey);

    // Validate category
    let category: MemoryCategory = "general";
    if (typeof item.category === "string" && (VALID_MEMORY_CATEGORIES as readonly string[]).includes(item.category)) {
      category = item.category as MemoryCategory;
    } else {
      category = heuristicSuggestCategory(rawKey, rawVal);
    }

    // Validate dates
    const expiresAt = typeof item.expiresAt === "string" && item.expiresAt.trim() ? item.expiresAt.trim().slice(0, 10) : null;
    const reviewDate = typeof item.reviewDate === "string" && item.reviewDate.trim() ? item.reviewDate.trim().slice(0, 10) : null;

    result.valid.push({
      id: typeof item.id === "string" && item.id.trim() ? item.id.trim() : undefined,
      key: rawKey,
      value: rawVal,
      category,
      createdAt: typeof item.createdAt === "string" ? item.createdAt : new Date().toISOString(),
      updatedAt: typeof item.updatedAt === "string" ? item.updatedAt : new Date().toISOString(),
      expiresAt,
      reviewDate,
    });
  }

  return result;
}

export interface DuplicateDetectionResult<T extends { key: string; value: string }> {
  unique: T[];
  updates: T[];
  exactDuplicates: T[];
}

/**
 * Detects duplicates and updates between existing memories and incoming imported facts.
 */
export function detectMemoryDuplicates<
  E extends { key: string; value: string },
  I extends { key: string; value: string }
>(existing: E[], incoming: I[]): DuplicateDetectionResult<I> {
  const existingMap = new Map<string, string>();
  for (const e of existing || []) {
    if (e.key) {
      existingMap.set(e.key.toLowerCase().trim(), (e.value || "").trim());
    }
  }

  const unique: I[] = [];
  const updates: I[] = [];
  const exactDuplicates: I[] = [];

  for (const item of incoming || []) {
    const keyNorm = (item.key || "").toLowerCase().trim();
    if (!existingMap.has(keyNorm)) {
      unique.push(item);
    } else {
      const existingVal = existingMap.get(keyNorm)!;
      if (existingVal === (item.value || "").trim()) {
        exactDuplicates.push(item);
      } else {
        updates.push(item);
      }
    }
  }

  return { unique, updates, exactDuplicates };
}

/**
 * Checks if a memory fact has expired based on its expiresAt date.
 */
export function isMemoryExpired(fact: { expiresAt?: string | null }, now: Date = new Date()): boolean {
  if (!fact.expiresAt) return false;
  const todayStr = now.toISOString().slice(0, 10);
  return fact.expiresAt < todayStr;
}

/**
 * Checks if a memory fact is due for review based on its reviewDate.
 */
export function isMemoryDueForReview(fact: { reviewDate?: string | null }, now: Date = new Date()): boolean {
  if (!fact.reviewDate) return false;
  const todayStr = now.toISOString().slice(0, 10);
  return fact.reviewDate <= todayStr;
}


