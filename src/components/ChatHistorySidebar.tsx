import React from "react";
import {
  Animated,
  Modal,
  Pressable,
  View,
  Text,
  TouchableOpacity,
  FlatList,
  StyleSheet,
} from "react-native";
import { X, Plus, Trash2, MessageSquare } from "lucide-react-native";
import type { Conversation } from "../types";
import { AI_FONTS, AI_UI, useEntranceAnimation } from "../theme";

interface Props {
  visible: boolean;
  conversations: Conversation[];
  activeId: string | null;
  onClose: () => void;
  onSelect: (id: string) => void;
  onNewChat: () => void;
  onDelete: (id: string) => void;
}

export const ChatHistorySidebar: React.FC<Props> = ({
  visible,
  conversations,
  activeId,
  onClose,
  onSelect,
  onNewChat,
  onDelete,
}) => {
  const entrance = useEntranceAnimation(visible);

  return (
    <Modal visible={visible} animationType="fade" transparent onRequestClose={onClose}>
      <Pressable style={styles.overlay} onPress={onClose}>
        <Animated.View style={[styles.drawer, entrance]}>
          <Pressable style={{ flex: 1 }} onPress={(e) => e.stopPropagation()}>
            <View style={styles.header}>
              <Text style={styles.title}>Conversations</Text>
              <TouchableOpacity onPress={onClose}>
                <X size={20} strokeWidth={1.8} color={AI_UI.text} />
              </TouchableOpacity>
            </View>

            <TouchableOpacity
              style={styles.newBtn}
              onPress={() => {
                onNewChat();
                onClose();
              }}
            >
              <Plus size={18} strokeWidth={1.8} color={AI_UI.primaryText} />
              <Text style={styles.newBtnText}>New Chat</Text>
            </TouchableOpacity>

            <FlatList
              data={conversations}
              keyExtractor={(c) => c.id}
              contentContainerStyle={styles.list}
              ListEmptyComponent={<Text style={styles.empty}>No saved conversations.</Text>}
              renderItem={({ item }) => {
                const active = item.id === activeId;
                return (
                  <View style={[styles.row, active && styles.rowActive]}>
                    <TouchableOpacity
                      style={styles.rowMain}
                      onPress={() => {
                        onSelect(item.id);
                        onClose();
                      }}
                    >
                      <MessageSquare
                        size={16}
                        strokeWidth={1.8}
                        color={active ? AI_UI.primaryText : AI_UI.muted}
                      />
                      <Text
                        style={[styles.rowTitle, active && { color: AI_UI.primaryText }]}
                        numberOfLines={1}
                      >
                        {item.title || "Untitled Chat"}
                      </Text>
                    </TouchableOpacity>
                    <TouchableOpacity onPress={() => onDelete(item.id)}>
                      <Trash2
                        size={16}
                        strokeWidth={1.8}
                        color={active ? AI_UI.primaryText : AI_UI.danger}
                      />
                    </TouchableOpacity>
                  </View>
                );
              }}
            />
          </Pressable>
        </Animated.View>
      </Pressable>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: AI_UI.backdrop,
    flexDirection: "row",
  },
  drawer: {
    width: "80%",
    maxWidth: 320,
    backgroundColor: AI_UI.sheetBg,
    height: "100%",
    borderRightWidth: 1,
    borderRightColor: AI_UI.border,
    padding: 16,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 14,
  },
  title: { color: AI_UI.text, fontSize: 18, fontFamily: AI_FONTS.bold },
  newBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    backgroundColor: AI_UI.primaryBg,
    borderRadius: 999,
    paddingVertical: 11,
    marginBottom: 14,
  },
  newBtnText: { color: AI_UI.primaryText, fontFamily: AI_FONTS.semi, fontSize: 14 },
  list: { gap: 8 },
  empty: { color: AI_UI.muted, textAlign: "center", marginTop: 24, fontFamily: AI_FONTS.regular },
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 12,
    borderRadius: 14,
    backgroundColor: AI_UI.cardBg,
    borderWidth: 1,
    borderColor: AI_UI.cardBorder,
  },
  rowActive: { borderColor: AI_UI.pillActiveBg, backgroundColor: AI_UI.pillActiveBg },
  rowMain: { flexDirection: "row", alignItems: "center", gap: 8, flex: 1, marginRight: 8 },
  rowTitle: { color: AI_UI.textSoft, fontSize: 14, fontFamily: AI_FONTS.medium, flex: 1 },
});
