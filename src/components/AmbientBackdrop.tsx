import React from "react";
import { StyleSheet, View } from "react-native";
import { AI_UI } from "../theme";

export const AmbientBackdrop: React.FC = () => {
  return (
    <View style={styles.root} pointerEvents="none">
      <View style={styles.orbBlue} />
      <View style={styles.orbPink} />
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: AI_UI.bg,
    overflow: "hidden",
  },
  orbBlue: {
    position: "absolute",
    top: -90,
    left: -70,
    width: 300,
    height: 300,
    borderRadius: 150,
    backgroundColor: "rgba(138, 180, 255, 0.14)",
  },
  orbPink: {
    position: "absolute",
    bottom: 60,
    right: -80,
    width: 280,
    height: 280,
    borderRadius: 140,
    backgroundColor: "rgba(255, 110, 199, 0.11)",
  },
});
