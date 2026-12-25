import React from "react";
import { Animated, View, Text, TouchableOpacity, StyleSheet } from "react-native";
import { BlurView } from "expo-blur";
import { MessageSquare, CheckSquare, Brain, Languages, FileText, Smartphone } from "lucide-react-native";
import { AI_FONTS, AI_UI, useEntranceAnimation } from "../theme";

export type ActiveTab = "chat" | "tasks" | "memory" | "translator" | "docs" | "devices";

interface Props {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  pendingTasksCount?: number;
}

const TABS: { id: ActiveTab; label: string; Icon: any }[] = [
  { id: "chat", label: "Chat", Icon: MessageSquare },
  { id: "tasks", label: "Tasks", Icon: CheckSquare },
  { id: "memory", label: "Memory", Icon: Brain },
  { id: "translator", label: "Translate", Icon: Languages },
  { id: "docs", label: "Docs", Icon: FileText },
  { id: "devices", label: "Device", Icon: Smartphone },
];

export const BottomNavBar: React.FC<Props> = ({
  activeTab,
  onSelectTab,
  pendingTasksCount = 0,
}) => {
  const entrance = useEntranceAnimation(true);

  return (
    <Animated.View style={[styles.floatingWrap, entrance]} pointerEvents="box-none">
      <BlurView intensity={60} tint="dark" style={styles.pill}>
        <View style={styles.topSpecular} />
        <View style={styles.row}>
          {TABS.map(({ id, label, Icon }) => {
            const active = activeTab === id;
            return (
              <TouchableOpacity
                key={id}
                style={[styles.tab, active && styles.tabActive]}
                onPress={() => onSelectTab(id)}
                activeOpacity={0.8}
              >
                <View>
                  <Icon
                    size={19}
                    strokeWidth={1.8}
                    color={active ? AI_UI.pillActiveText : AI_UI.muted}
                  />
                  {id === "tasks" && pendingTasksCount > 0 && (
                    <View style={styles.badge}>
                      <Text style={styles.badgeText}>{pendingTasksCount}</Text>
                    </View>
                  )}
                </View>
                <Text style={[styles.label, active && styles.labelActive]}>{label}</Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </BlurView>
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  floatingWrap: {
    position: "absolute",
    left: 16,
    right: 16,
    bottom: 25,
  },
  pill: {
    borderRadius: 999,
    overflow: "hidden",
    backgroundColor: AI_UI.footerBg,
    borderWidth: 1,
    borderColor: AI_UI.border,
  },
  topSpecular: {
    position: "absolute",
    top: 0,
    left: 24,
    right: 24,
    height: 1,
    backgroundColor: AI_UI.specTopRim,
  },
  row: {
    flexDirection: "row",
    padding: 6,
    gap: 4,
  },
  tab: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 7,
    borderRadius: 999,
    gap: 2,
  },
  tabActive: {
    backgroundColor: AI_UI.pillActiveBg,
  },
  label: {
    fontSize: 10,
    color: AI_UI.muted,
    fontFamily: AI_FONTS.medium,
  },
  labelActive: {
    color: AI_UI.pillActiveText,
    fontFamily: AI_FONTS.semi,
  },
  badge: {
    position: "absolute",
    top: -4,
    right: -8,
    backgroundColor: AI_UI.accentPink,
    borderRadius: 8,
    minWidth: 14,
    height: 14,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 3,
  },
  badgeText: {
    color: "#FFFFFF",
    fontSize: 9,
    fontFamily: AI_FONTS.bold,
  },
});
