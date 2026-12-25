import React, { useEffect, useRef } from "react";
import { AccessibilityInfo, Animated, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { Mic, MicOff, Sparkles } from "lucide-react-native";
import { AI_FONTS, AI_UI } from "../theme";

interface Props {
  active?: boolean;
  speaking?: boolean;
  size?: number;
  label?: string;
  onPress: () => void;
}

export const ArcReactorButton: React.FC<Props> = ({
  active = false,
  speaking = false,
  size = 92,
  label,
  onPress,
}) => {
  const pulse = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    let mounted = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then((reduced) => {
        if (!mounted || reduced || (!active && !speaking)) {
          pulse.setValue(1);
          return;
        }
        Animated.loop(
          Animated.sequence([
            Animated.timing(pulse, { toValue: 1.12, duration: 750, useNativeDriver: true }),
            Animated.timing(pulse, { toValue: 1, duration: 750, useNativeDriver: true }),
          ])
        ).start();
      })
      .catch(() => {});
    return () => {
      mounted = false;
      pulse.stopAnimation();
    };
  }, [active, speaking, pulse]);

  const ringColor = speaking
    ? AI_UI.accentPink
    : active
    ? AI_UI.accentBlue
    : AI_UI.borderStrong;

  return (
    <View style={styles.wrap}>
      <TouchableOpacity activeOpacity={0.85} onPress={onPress}>
        <Animated.View
          style={[
            styles.outerRing,
            {
              width: size + 22,
              height: size + 22,
              borderRadius: (size + 22) / 2,
              borderColor: ringColor,
              transform: [{ scale: pulse }],
            },
          ]}
        >
          <View
            style={[
              styles.innerCore,
              {
                width: size,
                height: size,
                borderRadius: size / 2,
                borderColor: active || speaking ? ringColor : AI_UI.border,
                backgroundColor: active ? AI_UI.primaryBg : AI_UI.panelStrong,
              },
            ]}
          >
            {speaking ? (
              <Sparkles size={size * 0.32} strokeWidth={1.8} color={AI_UI.accentPink} />
            ) : active ? (
              <Mic size={size * 0.32} strokeWidth={1.8} color={AI_UI.primaryText} />
            ) : (
              <MicOff size={size * 0.3} strokeWidth={1.8} color={AI_UI.text} />
            )}
          </View>
        </Animated.View>
      </TouchableOpacity>
      {label ? <Text style={styles.label}>{label}</Text> : null}
    </View>
  );
};

const styles = StyleSheet.create({
  wrap: {
    alignItems: "center",
    gap: 10,
  },
  outerRing: {
    borderWidth: 1,
    backgroundColor: AI_UI.cardBg,
    alignItems: "center",
    justifyContent: "center",
  },
  innerCore: {
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  label: {
    color: AI_UI.mutedGlass,
    fontSize: 12,
    fontFamily: AI_FONTS.medium,
  },
});
