import React, { useEffect, useRef } from "react";
import { Animated, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { Mic, MicOff, Sparkles } from "lucide-react-native";
import { THEME } from "../theme";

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
  size = 96,
  label,
  onPress,
}) => {
  const pulse = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (!active && !speaking) {
      pulse.setValue(1);
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1.14, duration: 750, useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 1, duration: 750, useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [active, speaking, pulse]);

  const ringColor = speaking ? THEME.emerald : active ? THEME.amber : THEME.cyan;

  return (
    <View style={styles.wrap}>
      <TouchableOpacity activeOpacity={0.85} onPress={onPress}>
        <Animated.View
          style={[
            styles.outerRing,
            {
              width: size + 20,
              height: size + 20,
              borderRadius: (size + 20) / 2,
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
                borderColor: ringColor,
              },
            ]}
          >
            {speaking ? (
              <Sparkles size={size * 0.34} color={ringColor} />
            ) : active ? (
              <Mic size={size * 0.34} color={ringColor} />
            ) : (
              <MicOff size={size * 0.32} color={THEME.cyan} />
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
    borderWidth: 2,
    backgroundColor: "rgba(6, 182, 212, 0.08)",
    alignItems: "center",
    justifyContent: "center",
  },
  innerCore: {
    borderWidth: 2,
    backgroundColor: THEME.surface,
    alignItems: "center",
    justifyContent: "center",
  },
  label: {
    color: THEME.textMuted,
    fontSize: 12,
    fontWeight: "600",
  },
});
