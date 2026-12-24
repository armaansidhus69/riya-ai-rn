/**
 * Lightweight local mood detection for Riya.
 *
 * Deliberately NOT a second model call. Mood is a tone hint, not a hard
 * decision -- a lexicon plus a few typographic signals is accurate enough to
 * steer wording, costs nothing, adds no latency, and can't fail or rate-limit
 * mid-conversation. The detected mood is injected into the existing system
 * prompt, so the model still writes every word; this only decides which
 * register it writes in.
 *
 * Covers English, Roman Hinglish, Roman Punjabi, Devanagari and Gurmukhi,
 * since Riya mirrors all five (see server.ts persona section 2).
 */

export type Mood =
  | "happy"
  | "excited"
  | "sad"
  | "frustrated"
  | "angry"
  | "confused"
  | "joking"
  | "neutral";

export type Confidence = "low" | "medium" | "high";

export interface MoodRead {
  mood: Mood;
  confidence: Confidence;
  score: number;
  /** Human-readable list of what fired, for tests and debugging. */
  signals: string[];
  /** True when this mood was inherited from the previous turn, not the current text. */
  carriedOver: boolean;
}

/** Every mood except neutral, i.e. the ones a lexicon can actually match. */
const SCORED_MOODS = [
  "happy",
  "excited",
  "sad",
  "frustrated",
  "angry",
  "confused",
  "joking",
] as const;

type ScoredMood = (typeof SCORED_MOODS)[number];

/**
 * Terms per mood. Multi-word entries are the strongest signal (an explicit
 * phrase like "mood off" is far less ambiguous than a single adjective), so
 * they get a higher weight below.
 *
 * Latin-script terms are matched on word boundaries. Devanagari and Gurmukhi
 * terms are matched as substrings, because JS \b is defined in terms of ASCII
 * \w -- /\bखुश\b/ can never match.
 */
const LEXICON: Record<ScoredMood, string[]> = {
  happy: [
    // English
    "happy", "glad", "lovely", "went well", "all good", "feeling good", "feel good",
    "good news", "pleased", "love it", "loving it", "not bad", "pretty good", "content",
    // Roman Hinglish / Punjabi
    "khush", "acha laga", "accha laga", "achha laga", "badhiya", "badiya", "vadhia",
    "mast", "sahi hai", "maza aaya", "mazaa aaya", "sukoon", "changa", "sohna",
    "bahut acha", "bohot acha", "theek chal raha",
    // Devanagari / Gurmukhi
    "खुश", "बढ़िया", "अच्छा लगा", "मज़ा आया", "मजा आया", "मस्त", "सुकून",
    "ਖੁਸ਼", "ਵਧੀਆ", "ਚੰਗਾ", "ਸੋਹਣਾ",
  ],
  excited: [
    // English
    "yes", "yess", "yay", "yayy", "woohoo", "finally", "omg", "let's go", "lets go",
    "cant wait", "can't wait", "so excited", "pumped", "hyped", "amazing", "incredible",
    "awesome", "it works", "it worked", "we did it", "did it", "nailed it", "crushed it",
    "aced", "no way", "holy", "legend", "banger", "goat",
    // Roman Hinglish / Punjabi
    "arre wah", "are wah", "wah", "kya baat", "kamaal", "kamal hai", "gazab", "gajab",
    "ho gaya", "hogaya", "ban gaya", "chal gaya", "mil gaya", "jhakaas", "ekdum",
    "balle", "oye hoye", "shabaash", "shabash", "maza aa gaya",
    // Devanagari / Gurmukhi
    "वाह", "कमाल", "गज़ब", "गजब", "हो गया", "क्या बात", "बल्ले",
    "ਬੱਲੇ", "ਕਮਾਲ", "ਵਾਹ", "ਹੋ ਗਿਆ",
  ],
  sad: [
    // English
    "sad", "feeling low", "feel low", "feeling down", "feel down", "upset", "crying",
    "cried", "lonely", "depressed", "heartbroken", "broke my heart", "worst day",
    "terrible day", "awful day", "not okay", "not ok", "feel bad", "feeling bad",
    "hurts", "it hurts", "gave up", "hopeless", "exhausted",
    // Roman Hinglish / Punjabi
    "mood off", "mood kharab", "mood nahi", "dukh", "dukhi", "udaas", "ro raha",
    "ro rahi", "rona aa", "dil toot", "dil tut", "akela", "bura lag", "bura laga",
    "man nahi", "dil nahi", "tabiyat kharab", "thak gaya", "thak gayi", "himmat nahi",
    // Strain / worry. Phrases for "pressure" rather than the bare word, which
    // also shows up in blood pressure, tyre pressure, pressure cooker.
    "stressed", "overwhelmed", "burnt out", "burnout", "under pressure",
    "pressure hai", "pressure tha", "pressure me", "tension", "chinta", "ghabra",
    // Devanagari / Gurmukhi
    "उदास", "दुखी", "दुख", "मूड ऑफ", "मूड खराब", "दिल टूट", "रो रहा", "रो रही",
    "बुरा लगा", "अकेला", "थक गया", "तनाव", "चिंता", "घबरा", "दबाव",
    "ਉਦਾਸ", "ਦੁਖੀ", "ਮੂਡ ਆਫ", "ਦਿਲ ਟੁੱਟ", "ਰੋ ਰਿਹਾ", "ਥੱਕ ਗਿਆ", "ਚਿੰਤਾ", "ਤਣਾਅ", "ਘਬਰਾ",
  ],
  frustrated: [
    // English
    "ugh", "argh", "annoying", "annoyed", "frustrating", "frustrated", "fed up",
    "sick of", "tired of", "not working", "doesnt work", "doesn't work", "wont work",
    "won't work", "still broken", "still failing", "keeps failing", "stuck", "waste of time",
    "hate this", "so slow", "again and again", "third time", "for the tenth time",
    "why is this", "cant get it", "can't get it", "nothing works", "damn", "wtf",
    "bullshit", "crap", "give up",
    // Roman Hinglish / Punjabi
    "pareshan", "tang aa", "tang ho", "dimag kharab", "dimaag kharab", "sar dard",
    "kaam nahi kar", "kam nahi kar", "ho hi nahi raha", "chal hi nahi raha",
    "band baj", "kitni baar", "phir se wahi", "fir se wahi", "har baar", "hat gaya",
    "chid", "jhalla",
    // Devanagari / Gurmukhi
    "परेशान", "तंग", "दिमाग खराब", "काम नहीं कर", "फिर से वही", "सिर दर्द",
    "ਪਰੇਸ਼ਾਨ", "ਤੰਗ", "ਦਿਮਾਗ ਖਰਾਬ", "ਕੰਮ ਨਹੀਂ ਕਰ",
  ],
  angry: [
    // English
    "angry", "furious", "livid", "pissed", "shut up", "how dare", "unacceptable",
    "ridiculous", "useless", "worthless", "disgusting", "outrageous", "sick and tired",
    // Roman Hinglish / Punjabi
    "gussa", "gusse", "bakwaas", "bakwas", "bekaar", "bekar", "faltu", "chup kar",
    "badtameez", "tameez", "nikal", "besharam",
    // Devanagari / Gurmukhi
    "गुस्सा", "बकवास", "बेकार", "फालतू", "चुप कर", "बदतमीज़",
    "ਗੁੱਸਾ", "ਬਕਵਾਸ", "ਬੇਕਾਰ", "ਚੁੱਪ ਕਰ",
  ],
  confused: [
    // English
    "confused", "confusing", "dont understand", "don't understand", "didnt understand",
    "didn't understand", "what do you mean", "what does that mean", "huh", "unclear",
    "no idea", "im lost", "i'm lost", "doesnt make sense", "doesn't make sense",
    "make sense", "wait what", "how does this", "how does that", "which one",
    // Roman Hinglish / Punjabi
    "samajh nahi", "samjha nahi", "samajh na", "kya matlab", "matlab kya", "ki matlab",
    "pata nahi", "kuch samajh", "kaise hota", "kaise karu", "kaise karna",
    // Devanagari / Gurmukhi
    "समझ नहीं", "क्या मतलब", "मतलब क्या", "पता नहीं", "कैसे कर", "समझा नहीं",
    "ਸਮਝ ਨਹੀਂ", "ਕੀ ਮਤਲਬ", "ਪਤਾ ਨਹੀਂ",
  ],
  joking: [
    // English
    "lol", "lmao", "lmfao", "rofl", "haha", "hahaha", "hehe", "heh", "jk",
    "just kidding", "kidding", "joking", "im dead", "i'm dead", "sarcasm",
    "no cap", "savage", "roasted",
    // Roman Hinglish / Punjabi
    "mazak", "mazaak", "majak", "hasi", "hassi", "hass", "chutkula", "tang kar rahi",
    "tang kar raha", "pagal hai", "pagal ho",
    // Devanagari / Gurmukhi
    "मज़ाक", "मजाक", "हंसी", "हाहा", "पागल है",
    "ਮਜ਼ਾਕ", "ਹੱਸ", "ਹਾਹਾ",
  ],
};

/** Emoji are a strong, near-unambiguous signal, so they outweigh single words. */
const EMOJI: Record<ScoredMood, string[]> = {
  happy: ["🙂", "😊", "😄", "😃", "☺️", "🥰", "😌", "💛", "❤️", "🤗"],
  excited: ["🔥", "🎉", "🥳", "😍", "🤩", "💪", "🙌", "✨", "🚀", "⚡", "🏆", "💯", "🎊"],
  sad: ["😢", "😭", "💔", "🥺", "😞", "😔", "🙁", "☹️", "😥", "😪"],
  frustrated: ["😤", "😩", "😫", "🙄", "😑", "😮‍💨", "🤦", "🤷"],
  angry: ["😡", "🤬", "👿", "😠", "💢"],
  confused: ["🤔", "😕", "😐", "❓", "🤨", "😵‍💫"],
  joking: ["😂", "🤣", "😅", "😜", "😝", "🤪", "😆", "😹", "😏"],
};

/**
 * Negators. English ones are checked only BEFORE the matched term ("not happy"),
 * Indic ones in both directions, because Hindi and Punjabi trail the negation
 * ("khush nahi hoon"). Checking English negators in both directions would break
 * sentences like "I'm happy but not sure about the date".
 *
 * "mat" / "मत" is the Hindi prohibitive, and it matters: "tension mat le" and
 * "chinta mat kar" are reassurance, the opposite of the words they contain.
 */
const NEG_BEFORE = ["not ", "no ", "never ", "n't ", "dont ", "don't ", "isnt ", "isn't ", "aint ", "ain't ", "hardly ", "barely "];
const NEG_EITHER = ["nahi", "nahin", "nai ", "nahiyo", "mat ", "नहीं", "ना ", "मत ", "ਨਹੀਂ", "ਨਾ ", "ਮਤ "];
const NEG_WINDOW = 14;

/** Caps words that carry no emotional energy, so ALL-CAPS detection skips them. */
const ACRONYMS = new Set([
  "API", "URL", "SMS", "PDF", "USA", "CEO", "CTO", "ASAP", "FYI", "OTP", "ATM",
  "GPS", "HTML", "CSS", "JSON", "HTTP", "HTTPS", "SQL", "CSV", "PNG", "JPG",
  "OK", "OKAY", "TV", "PC", "OS", "AI", "ML", "UI", "UX", "IT", "HR", "DOB",
  "IST", "AM", "PM", "WFH", "EMI", "GST", "PAN", "IPL", "BTW", "IMO", "TBH",
]);

const WEIGHT_PHRASE = 3;
const WEIGHT_WORD = 2;
const WEIGHT_EMOJI = 3;
const MIN_SCORE = 2;

/**
 * Tie-break order. Leans toward the moods where getting it wrong is more
 * costly: reading distress as banter is worse than the reverse, so sad,
 * frustrated and angry outrank joking.
 */
const PRIORITY: ScoredMood[] = ["sad", "angry", "frustrated", "confused", "joking", "excited", "happy"];

const hasLatin = (s: string) => /[a-z]/i.test(s);

/**
 * Intensifiers people drop into the middle of a set phrase -- "feeling really
 * low", "mood bilkul off", "fed completely up". Matching phrases rigidly misses
 * every one of these, so one intervening intensifier is tolerated.
 */
const INTENSIFIERS = [
  "really", "so", "very", "too", "extremely", "kinda", "pretty", "quite", "super", "completely",
  "bahut", "bohot", "bilkul", "thoda", "zyada", "ekdum", "poora", "puri", "itna", "kaafi",
  "बहुत", "बिल्कुल", "थोड़ा", "ज़्यादा", "पूरा", "काफी",
  "ਬਹੁਤ", "ਬਿਲਕੁਲ", "ਥੋੜਾ", "ਕਾਫੀ",
].join("|");

/** Compiled term patterns, cached across requests -- the lexicon is static. */
const RE_CACHE = new Map<string, RegExp>();

function termRegex(term: string): RegExp {
  const cached = RE_CACHE.get(term);
  if (cached) return cached;

  const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const body = escaped.replace(/ +/g, `\\s+(?:(?:${INTENSIFIERS})\\s+)?`);
  // \b is defined in terms of ASCII \w, so it only works on Latin-script terms
  // -- /\bखुश\b/ can never match. Indic terms keep substring semantics.
  const latin = hasLatin(term);
  const left = latin && /^\w/.test(term) ? "\\b" : "";
  const right = latin && /\w$/.test(term) ? "\\b" : "";
  const re = new RegExp(`${left}${body}${right}`, "i");
  RE_CACHE.set(term, re);
  return re;
}

/** True if `term` occurs in `text` and isn't negated nearby. */
function matches(text: string, term: string): { hit: boolean; negated: boolean } {
  const m = termRegex(term).exec(text);
  if (!m) return { hit: false, negated: false };

  const index = m.index;
  // m[0], not term -- an absorbed intensifier makes the match longer than the term.
  const end = index + m[0].length;
  const before = text.slice(Math.max(0, index - NEG_WINDOW), index);
  const after = text.slice(end, end + NEG_WINDOW);
  const negated =
    NEG_BEFORE.some((n) => before.includes(n)) ||
    NEG_EITHER.some((n) => before.includes(n) || after.includes(n));

  return { hit: true, negated };
}

/** Detects shouting, letter-stretching and punctuation pile-ups. */
function energySignals(raw: string) {
  const capsWords = (raw.match(/\b[A-Z]{3,}\b/g) || []).filter((w) => !ACRONYMS.has(w));
  const shouting = capsWords.length > 0;
  // 3+ of the same letter: "yesss", "nooo", "ughhh".
  const stretched = /([a-zA-Z])\1{2,}/.test(raw);
  const bangs = (raw.match(/!/g) || []).length;
  const queries = (raw.match(/\?/g) || []).length;
  const ellipsis = /\.{3,}|…/.test(raw);
  return { shouting, stretched, bangs, queries, ellipsis };
}

/**
 * Reads the mood of the current message, falling back to the previous user turn
 * when the current one is too short to carry a signal ("haan", "ok", "hmm").
 *
 * @param message      The user's current message.
 * @param prevUserText The previous user message, if any. Used only for carry-over.
 */
export function detectMood(message: string, prevUserText = ""): MoodRead {
  const raw = (message || "").trim();
  if (!raw) return { mood: "neutral", confidence: "high", score: 0, signals: [], carriedOver: false };

  const text = raw.toLowerCase();
  const scores: Record<ScoredMood, number> = {
    happy: 0, excited: 0, sad: 0, frustrated: 0, angry: 0, confused: 0, joking: 0,
  };
  const signals: string[] = [];

  // 1. Lexicon.
  for (const mood of SCORED_MOODS) {
    for (const term of LEXICON[mood]) {
      const { hit, negated } = matches(text, term);
      if (!hit) continue;
      if (negated) {
        // "khush nahi hoon" -> not happy, and mildly sad. Negated negatives are
        // just cancelled ("gussa nahi hoon" isn't happy, it's neutral).
        if (mood === "happy" || mood === "excited") {
          scores.sad += WEIGHT_WORD;
          signals.push(`negated:${term}->sad`);
        } else {
          signals.push(`negated:${term}`);
        }
        continue;
      }
      const weight = term.includes(" ") ? WEIGHT_PHRASE : WEIGHT_WORD;
      scores[mood] += weight;
      signals.push(`${mood}:${term}`);
    }
  }

  // 2. Emoji.
  for (const mood of SCORED_MOODS) {
    for (const e of EMOJI[mood]) {
      if (raw.includes(e)) {
        scores[mood] += WEIGHT_EMOJI;
        signals.push(`${mood}:${e}`);
      }
    }
  }

  // 3. Typography amplifies whatever is already there rather than deciding on
  //    its own -- "OK FINE" and "WE WON" are both shouting, opposite moods.
  const { shouting, stretched, bangs, queries, ellipsis } = energySignals(raw);
  const energy = (shouting ? 2 : 0) + (stretched ? 1 : 0) + (bangs >= 2 ? 2 : bangs === 1 ? 1 : 0);
  if (energy > 0) {
    signals.push(`energy:${energy}${shouting ? " caps" : ""}${stretched ? " stretched" : ""}${bangs ? ` bangs=${bangs}` : ""}`);
    if (scores.excited > 0 || scores.happy > 0) scores.excited += energy;
    if (scores.angry > 0) scores.angry += energy;
    if (scores.frustrated > 0) scores.frustrated += Math.min(energy, 2);
    if (scores.joking > 0) scores.joking += 1;
    const anyNegative = scores.sad + scores.frustrated + scores.angry + scores.confused > 0;
    // Pure energy with nothing negative around it reads as excitement.
    if (!anyNegative && scores.excited === 0 && scores.happy === 0 && energy >= 3) {
      scores.excited += 2;
      signals.push("excited:bare-energy");
    }
  }
  if (queries >= 2) {
    scores.confused += 2;
    signals.push(`confused:?x${queries}`);
  }
  if (ellipsis) {
    if (scores.sad > 0) scores.sad += 1;
    else if (scores.confused > 0) scores.confused += 1;
    signals.push("ellipsis");
  }

  // 4. Excitement subsumes happiness -- it's the same polarity with more energy,
  //    so don't let a shared keyword split the vote between them.
  if (scores.excited > 0 && scores.happy > 0) {
    scores.excited += 1;
  }

  // 5. Pick the winner.
  let best: ScoredMood | null = null;
  let bestScore = 0;
  for (const mood of PRIORITY) {
    if (scores[mood] > bestScore) {
      best = mood;
      bestScore = scores[mood];
    }
  }

  if (best && bestScore >= MIN_SCORE) {
    return {
      mood: best,
      confidence: bestScore >= 5 ? "high" : bestScore >= 3 ? "medium" : "low",
      score: bestScore,
      signals,
      carriedOver: false,
    };
  }

  // 6. Carry-over: a bare "haan" or "ok" right after something heavy is still
  //    part of that moment, so don't snap back to neutral and lose the thread.
  const wordCount = raw.split(/\s+/).filter(Boolean).length;
  if (wordCount <= 4 && prevUserText) {
    const prev = detectMood(prevUserText);
    const sticky: Mood[] = ["sad", "frustrated", "angry", "excited"];
    if (!prev.carriedOver && prev.score >= 3 && sticky.includes(prev.mood)) {
      return {
        mood: prev.mood,
        confidence: "low",
        score: prev.score,
        signals: [...signals, `carried-over-from-previous:${prev.mood}`],
        carriedOver: true,
      };
    }
  }

  return { mood: "neutral", confidence: signals.length ? "low" : "high", score: bestScore, signals, carriedOver: false };
}

/** Per-mood tone guidance. Only the detected mood's block is sent to the model. */
const DIRECTIVES: Record<Mood, string> = {
  happy: `They're in a good mood. Match it warmly and stay brief — one light line is plenty. Don't gush or pile on exclamation marks.`,
  excited: `They're hyped. React FIRST, information second — lead with the celebration ("OHHH finally 🔥", "ARRE WAH!", "let's gooo 😂"). Match their energy level, caps and emoji included, and keep it short. Don't dampen it with caveats or a lecture.`,
  sad: `They're low. Drop all jokes and teasing completely. Open with one short, genuine acknowledgement, then ONE gentle question inviting them to say more ("Ohh... kya hua yaar? Bata na."). Do not lecture, do not list solutions unless they ask, do not say "I understand how you feel", and do not make it about you or claim to feel sad too. Short and steady beats long and sweet.`,
  frustrated: `Something is blocking them. Acknowledge the annoyance in one beat, then get practical fast — the next concrete step, not sympathy. No cheerfulness, no "calm down", no "take a deep breath". If the thing that broke is yours, say so plainly and fix it.`,
  angry: `They're angry. Stay calm and short. Do NOT match the anger, get defensive, or over-apologise. If it's aimed at you, own it in one line and move straight to fixing it. If it's aimed elsewhere, be on their side without escalating. No jokes.`,
  confused: `They're not following. Slow down: one idea at a time, plain words, a concrete example. Do NOT repeat the same explanation in the same shape — come at it from a different angle. If you can't tell which part lost them, ask exactly one short question.`,
  joking: `They're messing around. Play along and tease back lightly — banter, don't analyse. Never explain the joke or announce that you got it. Keep it to a line.`,
  neutral: `No strong mood signal. Use your normal warm register — don't manufacture emotion or force enthusiasm.`,
};

/**
 * Builds the prompt block for a detected mood. Returns "" for a confident
 * neutral read, so ordinary turns cost no extra tokens.
 */
export function moodDirective(read: MoodRead): string {
  if (read.mood === "neutral" && !read.carriedOver) return "";

  const hedge = read.carriedOver
    ? `This is carried over from their previous message — this one was too short to read on its own, so treat it as a soft signal.`
    : read.confidence === "low"
      ? `This is a weak read, so hold it loosely.`
      : "";

  return `CURRENT MOOD READ: ${read.mood} (confidence: ${read.confidence})
${DIRECTIVES[read.mood]}${hedge ? `\n${hedge}` : ""}
This read comes from a keyword scan and can be wrong. NEVER name it out loud, never say you detected, sensed or noticed a mood, and never ask them to confirm it — just let it shape your wording. If their next message contradicts it, follow the message.`;
}
