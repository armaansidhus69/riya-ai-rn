export function cleanTtsText(text: string): string {
  return text
    .replace(/```[\s\S]*?```/g, "")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/[*_~#>]/g, "")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/\s+/g, " ")
    .trim();
}

export async function speakWithFallback(
  rawText: string,
  tryNeural: (cleanText: string) => Promise<boolean>,
  fallbackSpeak: (cleanText: string) => Promise<void>
): Promise<void> {
  const clean = cleanTtsText(rawText);
  if (!clean) return;
  try {
    const ok = await tryNeural(clean);
    if (ok) return;
  } catch {
    // Fall through to device TTS
  }
  await fallbackSpeak(clean);
}
