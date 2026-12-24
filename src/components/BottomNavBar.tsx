import React from "react";
import { View, Text, TouchableOpacity, StyleSheet } from "react-native";
import { MessageSquare, CheckSquare, Brain, Languages, Smartphone } from "lucide-react-native";
import { THEME } from "../theme";

export type ActiveTab = "chat" | "tasks" | "memory" | "translator" | "devices";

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
  { id: "devices", label: "Device", Icon: Smartphone },
];

export const BottomNavBar: React.FC<Props> = ({
  activeTab,
  onSelectTab,
  pendingTasksCount = 0,
}) => {
  return (
    <View style={styles.container}>
      {TABS.map(({ id, label, Icon }) => {
        const active = activeTab === id;
        return (
          <TouchableOpacity
            key={id}
            style={[styles.tab, active && styles.tabActive]}
            onPress={() => onSelectTab(id)}
          >
            <View>
              <Icon size={20} color={active ? THEME.cyan : THEME.textDim} />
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
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    backgroundColor: THEME.surface,
    borderTopWidth: 1,
    borderTopColor: THEME.border,
    paddingVertical: 6,
    paddingHorizontal: 6,
  },
  tab: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 6,
    borderRadius: 10,
    gap: 3,
  },
  tabActive: {
    backgroundColor: THEME.cyanSoft,
  },
  label: {
    fontSize: 11,
    color: THEME.textDim,
    fontWeight: "600",
  },
  labelActive: {
    color: THEME.cyan,
  },
  badge: {
    position: "absolute",
    top: -4,
    right: -8,
    backgroundColor: THEME.amber,
    borderRadius: 8,
    minWidth: 15,
    height: 15,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 3,
  },
  badgeText: {
    color: "#030712",
    fontSize: 9,
    fontWeight: "800",
  },
});
