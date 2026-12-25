export function mergeTranscript(base: string, speech: string): string {
  const cleanBase = base.trim();
  const cleanSpeech = speech.trim();
  if (!cleanSpeech) return cleanBase;
  if (!cleanBase) return cleanSpeech;
  return `${cleanBase} ${cleanSpeech}`;
}
