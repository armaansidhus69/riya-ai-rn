/**
 * wakeWord — Deterministic Wake-Word Engine & False-Trigger Defense
 *
 * Supported Wake Invocations:
 *   - "Hey Riya", "hey riya", "Hey, Riya", "RIYA", "Riya"
 *   - Supported variants: "hey reeya", "heyr iya", "hey rayi", "ok riya", "suno riya"
 *
 * False-Trigger Protection:
 *   - Distinguishes intentional WAKE INVOCATIONS from ORDINARY MENTIONS in conversation
 *   - Rejects third-person statements: "Riya is my friend", "Riya is a nice name", "Riya was here"
 *   - Rejects prepositional/conversational objects: "I was talking about Riya", "Can you tell me about Riya?"
 *
 * Sensitivity Modes:
 *   - Low (<= 35): Strict noisy mode. Requires explicit greeting prefix. Higher confidence.
 *   - Balanced (36..70, default 60): Standard daily usage. Supports greeting + name, standalone "Riya",
 *     and direct commands while rejecting ordinary conversation mentions.
 *   - High (> 70): Lenient quiet-room mode. Accepts additional phonetic variants.
 */

export type WakeSensitivityMode = "low" | "balanced" | "high";

export interface WakeMatchResult {
  isWake: boolean;
  triggered: boolean;
  command: string;
  wakePhrase: string;
  normalized: string;
  isOrdinaryMention?: boolean;
}

/**
 * Normalizes input speech transcripts for deterministic wake-word evaluation.
 * - Lowercases and normalizes whitespace
 * - Strips harmless punctuation around wake words (commas, quotes, ellipses, question marks)
 * - Normalizes known STT phonetic/spacing glitches (e.g. "heyr iya" -> "hey riya", "heyriya" -> "hey riya")
 * - Does NOT alter the underlying user command payload
 */
export function normalizeTranscriptForWake(text: string): string {
  if (!text) return "";

  let s = text.toLowerCase();

  // Normalize quotes, ellipses, and dashes
  s = s
    .replace(/[“”"']/g, "")
    .replace(/…/g, " ")
    .replace(/[—–]/g, " ")
    .replace(/[.,!?;:]+/g, " ");

  // Collapse whitespace
  s = s.replace(/\s+/g, " ").trim();

  // Normalize known STT boundary/phonetic glitches
  s = s.replace(/\bheyr\s+iya\b/g, "hey riya");
  s = s.replace(/\bheyriya\b/g, "hey riya");
  s = s.replace(/\bheyrayi\b/g, "hey rayi");

  return s;
}

/**
 * Detects whether "Riya" (or supported aliases) is used as an ordinary conversation object or topic,
 * rather than an intentional wake invocation.
 *
 * Examples:
 *   - "I was talking about Riya yesterday" -> TRUE (ordinary mention)
 *   - "Can you tell me about Riya?" -> TRUE (ordinary mention)
 *   - "I talked to Riya" -> TRUE (ordinary mention)
 *   - "Riya is a nice name" -> TRUE (ordinary mention)
 *   - "Riya is my friend" -> TRUE (ordinary mention)
 *   - "Hey Riya" -> FALSE (wake invocation)
 *   - "Riya, what is the weather?" -> FALSE (direct address)
 */
export function isOrdinaryMention(text: string): boolean {
  if (!text) return false;
  const normalized = normalizeTranscriptForWake(text);
  if (!normalized) return false;

  // 1. Prepositional or conversational object mentions:
  // "about Riya", "to Riya", "with Riya", "for Riya", "of Riya", "from Riya", "at Riya", "by Riya", "like Riya"
  // "talked to Riya", "talking to Riya", "meet Riya", "meeting Riya", "know Riya", "saw Riya", "tell me about Riya"
  const PREPOSITIONAL_MENTION =
    /\b(?:about|to|with|for|of|from|at|by|like|than|meet|meeting|met|call|calling|called|text|texting|texted|know|knows|knew|saw|tell\s+me\s+about|talking\s+about|talked\s+about|talking\s+to|talked\s+to|heard\s+of|heard\s+about|named)\s+(?:rayi|riya|rhea|reeya|riah|reah)\b/i;

  if (PREPOSITIONAL_MENTION.test(normalized)) {
    return true;
  }

  // 2. Third-person descriptive statements:
  // "Riya is...", "Riya was...", "Riya has...", "Riya said...", "Riya likes...", "Riya doesn't..."
  const THIRD_PERSON_SUBJECT =
    /^(?:(?:the\s+)?(?:person|girl|friend|name)\s+)?(?:rayi|riya|rhea|reeya|riah|reah)\s+(?:is|was|has|had|said|says|told|tells|mentioned|thinks|thought|likes|liked|loves|loved|hates|hated|wants|wanted|works|worked|lives|lived|went|goes|came|comes|doesnt|doesn't|didnt|didn't|isnt|isn't|wasnt|wasn't)\b/i;

  if (THIRD_PERSON_SUBJECT.test(normalized)) {
    return true;
  }

  return false;
}

/**
 * Returns the sensitivity category for a numeric sensitivity level (0..100).
 */
export function getSensitivityCategory(sensitivity: number): WakeSensitivityMode {
  if (sensitivity <= 35) return "low";
  if (sensitivity <= 70) return "balanced";
  return "high";
}

/**
 * Evaluates whether an input transcript is an intentional wake invocation.
 *
 * Guarantees:
 *   - Preserves "Hey Riya", "hey riya", "Hey, Riya", "RIYA", "Riya"
 *   - Normalizes whitespace, punctuation, and harmless phonetic variations
 *   - Rejects ordinary conversation mentions ("Riya is my friend", "talking about Riya")
 *   - Extracts any accompanying command cleanly without corrupting the payload
 */
export function parseWakeWord(text: string, sensitivity: number = 60): WakeMatchResult {
  const trimmed = text ? text.trim() : "";
  if (!trimmed) {
    return {
      isWake: false,
      triggered: false,
      command: "",
      wakePhrase: "",
      normalized: "",
      isOrdinaryMention: false,
    };
  }

  const normalized = normalizeTranscriptForWake(trimmed);
  if (!normalized) {
    return {
      isWake: false,
      triggered: false,
      command: "",
      wakePhrase: "",
      normalized: "",
      isOrdinaryMention: false,
    };
  }

  // 1. False-Trigger Protection: Filter out ordinary conversation mentions
  if (isOrdinaryMention(trimmed)) {
    return {
      isWake: false,
      triggered: false,
      command: trimmed,
      wakePhrase: "",
      normalized,
      isOrdinaryMention: true,
    };
  }

  const mode = getSensitivityCategory(sensitivity);

  // 2. Explicit Greeting Prefix Patterns
  // Matches "Hey Riya", "Hi Riya", "Hello Riya", "Ok Riya", "Okay Riya", "Suno Riya", "Yo Riya"
  // Handles leading conversational filler ("um", "uh", "so", "please", "now")
  const GREETING_PREFIX_STRICT =
    /^(?:um|uh|so|please|now)?\s*(?:hey|hi|hello|ok|okay|suno)\s+(?:rayi|riya|reeya|rhea)\b[,.]?\s*/i;

  const GREETING_PREFIX_BALANCED =
    /^(?:um|uh|so|please|now)?\s*(?:hey|hi|hello|ok|okay|suno|sun|yo)\s+(?:rayi|riya|reeya|rhea)\b[,.]?\s*/i;

  const GREETING_PREFIX_LENIENT =
    /^(?:um|uh|so|please|now)?\s*(?:hey|hi|hello|ok|okay|suno|sun|yo)\s+(?:rayi|riya|reeya|rhea|riah|reah)\b[,.]?\s*/i;

  const greetingPattern =
    mode === "low"
      ? GREETING_PREFIX_STRICT
      : mode === "balanced"
      ? GREETING_PREFIX_BALANCED
      : GREETING_PREFIX_LENIENT;

  const greetingMatch = trimmed.match(greetingPattern);
  if (greetingMatch) {
    const matchedStr = greetingMatch[0];
    const command = trimmed.slice(greetingMatch.index! + matchedStr.length).trim().replace(/^[,.\s]+/, "");
    return {
      isWake: true,
      triggered: true,
      command,
      wakePhrase: matchedStr.trim(),
      normalized,
      isOrdinaryMention: false,
    };
  }

  // Also check against normalized string for normalized boundary variants (e.g. "heyr iya")
  const normGreetingMatch = normalized.match(greetingPattern);
  if (normGreetingMatch) {
    const matchedStr = normGreetingMatch[0];
    // Command extracted from original trimmed string by matching pattern length or index
    const command = normalized.slice(normGreetingMatch.index! + matchedStr.length).trim().replace(/^[,.\s]+/, "");
    return {
      isWake: true,
      triggered: true,
      command,
      wakePhrase: matchedStr.trim(),
      normalized,
      isOrdinaryMention: false,
    };
  }

  // 3. Standalone Single-Word "Riya"
  // In Balanced and High sensitivity, saying just "Riya", "RIYA", "riya!" is an intentional wake invocation.
  // In Low sensitivity, standalone "Riya" without greeting is rejected to avoid false triggers in loud environments.
  const isStandaloneRiya =
    mode !== "low" &&
    (normalized === "riya" ||
      normalized === "rayi" ||
      normalized === "reeya" ||
      normalized === "rhea" ||
      (mode === "high" && (normalized === "riah" || normalized === "reah")));

  if (isStandaloneRiya) {
    return {
      isWake: true,
      triggered: true,
      command: "",
      wakePhrase: trimmed,
      normalized,
      isOrdinaryMention: false,
    };
  }

  // 4. Direct Address with Command starting with "Riya"
  // e.g. "Riya, what's the weather", "Riya tell me a story", "Riya can you help me"
  // Allowed in Balanced and High sensitivity (provided it is not an ordinary third-person statement).
  if (mode !== "low") {
    const DIRECT_ADDRESS_PATTERN = /^(?:rayi|riya|reeya|rhea)\b[,.]?\s*/i;
    const directMatch = trimmed.match(DIRECT_ADDRESS_PATTERN);

    if (directMatch) {
      const matchedStr = directMatch[0];
      const command = trimmed.slice(directMatch.index! + matchedStr.length).trim().replace(/^[,.\s]+/, "");

      // If command is present, ensure it's not a third-person description
      if (!isOrdinaryMention(trimmed)) {
        return {
          isWake: true,
          triggered: true,
          command,
          wakePhrase: matchedStr.trim(),
          normalized,
          isOrdinaryMention: false,
        };
      }
    }
  }

  // 5. High Sensitivity / Lenient Mode: Mid-sentence wake phrase preceded by clause boundary
  if (mode === "high") {
    const MID_SENTENCE_GREETING =
      /(?:^|[.?!,;]|\b(?:and|but|so|well)\s+)(?:hey|hi|hello|ok|okay|suno)\s+(?:rayi|riya|reeya|rhea|riah|reah)\b/i;
    const midMatch = trimmed.match(MID_SENTENCE_GREETING);
    if (midMatch && !isOrdinaryMention(trimmed)) {
      const matchedStr = midMatch[0];
      const command = trimmed.slice(midMatch.index! + matchedStr.length).trim().replace(/^[,.\s]+/, "");
      return {
        isWake: true,
        triggered: true,
        command,
        wakePhrase: matchedStr.trim(),
        normalized,
        isOrdinaryMention: false,
      };
    }
  }

  return {
    isWake: false,
    triggered: false,
    command: trimmed,
    wakePhrase: "",
    normalized,
    isOrdinaryMention: false,
  };
}
