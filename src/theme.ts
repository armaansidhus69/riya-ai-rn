import { useEffect, useRef, useState } from "react";
import { AccessibilityInfo, Animated, Platform } from "react-native";

export const AI_UI = {
  // Backgrounds & Frosted Glass Surfaces
  bg: "#0B0D12",
  backdrop: "rgba(0,0,0,0.68)",
  panel: "rgba(255,255,255,0.07)",
  panelStrong: "rgba(255,255,255,0.12)",
  cardBg: "rgba(255,255,255,0.05)",
  dialogBg: "rgba(24,24,28,0.88)",
  sheetBg: "rgba(18,18,22,0.94)",
  footerBg: "rgba(14,14,18,0.96)",

  // Borders & Specular Highlights
  border: "rgba(255,255,255,0.14)",
  borderStrong: "rgba(255,255,255,0.30)",
  cardBorder: "rgba(255,255,255,0.08)",
  hairline: "rgba(255,255,255,0.10)",
  specTopRim: "rgba(255,255,255,0.35)",

  // High-Contrast White Capsules (Primary Buttons / Active Pills)
  primaryBg: "#FFFFFF",
  primaryText: "#111111",
  pillBg: "rgba(255,255,255,0.08)",
  pillActiveBg: "#FFFFFF",
  pillActiveText: "#111111",

  // Typography Colors
  text: "#FFFFFF",
  textSoft: "#F4F6FB",
  muted: "#8E8E93",
  mutedGlass: "#9AA3B5",

  // Accents & Status
  accentBlue: "#8AB4FF",
  accentPink: "#FF6EC7",
  danger: "#FF6961",
} as const;

export const AI_FONTS = {
  regular: Platform.OS === "ios" ? "System" : "Inter_400Regular",
  medium: Platform.OS === "ios" ? "System" : "Inter_500Medium",
  semi: Platform.OS === "ios" ? "System" : "Inter_600SemiBold",
  bold: Platform.OS === "ios" ? "System" : "Inter_700Bold",
  mono: Platform.OS === "ios" ? "Menlo" : "monospace",
} as const;

export const AI_MOTION = {
  entranceMs: 160,
  entranceTranslateY: 10,
  entranceInitialScale: 0.96,
};

/** Backwards-compatible alias mapped to Liquid Glass tokens. */
export const THEME = {
  bg: AI_UI.bg,
  surface: AI_UI.panel,
  surfaceAlt: AI_UI.panelStrong,
  border: AI_UI.cardBorder,
  cyan: AI_UI.primaryBg,
  cyanSoft: AI_UI.pillBg,
  amber: AI_UI.accentBlue,
  emerald: AI_UI.accentBlue,
  rose: AI_UI.danger,
  text: AI_UI.text,
  textMuted: AI_UI.muted,
  textDim: AI_UI.mutedGlass,
};

/** Crisp 160ms entrance animation respecting system reduced-motion. */
export function useEntranceAnimation(trigger: boolean = true) {
  const [reduceMotion, setReduceMotion] = useState(false);
  const opacity = useRef(new Animated.Value(trigger ? 0 : 1)).current;
  const translateY = useRef(
    new Animated.Value(trigger ? AI_MOTION.entranceTranslateY : 0)
  ).current;
  const scale = useRef(
    new Animated.Value(trigger ? AI_MOTION.entranceInitialScale : 1)
  ).current;

  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled()
      .then(setReduceMotion)
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!trigger) return;
    if (reduceMotion) {
      opacity.setValue(1);
      translateY.setValue(0);
      scale.setValue(1);
      return;
    }
    opacity.setValue(0);
    translateY.setValue(AI_MOTION.entranceTranslateY);
    scale.setValue(AI_MOTION.entranceInitialScale);

    Animated.parallel([
      Animated.timing(opacity, {
        toValue: 1,
        duration: AI_MOTION.entranceMs,
        useNativeDriver: true,
      }),
      Animated.timing(translateY, {
        toValue: 0,
        duration: AI_MOTION.entranceMs,
        useNativeDriver: true,
      }),
      Animated.timing(scale, {
        toValue: 1,
        duration: AI_MOTION.entranceMs,
        useNativeDriver: true,
      }),
    ]).start();
  }, [trigger, reduceMotion, opacity, translateY, scale]);

  return {
    opacity,
    transform: [{ translateY }, { scale }],
  };
}
