import React from "react";
import {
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
import { THEME } from "../theme";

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
  return (
    <Modal visible={visible} animationType="fade" transparent onRequestClose={onClose}>
      <Pressable style={styles.overlay} onPress={onClose}>
        <Pressable style={styles.drawer} onPress={(e) => e.stopPropagation()}>
          <View style={styles.header}>
            <Text style={styles.title}>Conversations</Text>
            <TouchableOpacity onPress={onClose}>
              <X size={20} color={THEME.text} />
            </TouchableOpacity>
          </View>

          <TouchableOpacity
            style={styles.newBtn}
            onPress={() => {
              onNewChat();
              onClose();
            }}
          >
            <Plus size={18} color="#030712" />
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
                    <MessageSquare size={16} color={active ? THEME.cyan : THEME.textDim} />
                    <Text style={styles.rowTitle} numberOfLines={1}>
                      {item.title || "Untitled Chat"}
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity onPress={() => onDelete(item.id)}>
                    <Trash2 size={16} color={THEME.rose} />
                  </TouchableOpacity>
                </View>
              );
            }}
          />
        </Pressable>
      </Pressable>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.65)",
    flexDirection: "row",
  },
  drawer: {
    width: "80%",
    maxWidth: 320,
    backgroundColor: THEME.surface,
    height: "100%",
    borderRightWidth: 1,
    borderRightColor: THEME.border,
    padding: 16,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 14,
  },
  title: { color: THEME.text, fontSize: 18, fontWeight: "700" },
  newBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    backgroundColor: THEME.cyan,
    borderRadius: 10,
    paddingVertical: 11,
    marginBottom: 14,
  },
  newBtnText: { color: "#030712", fontWeight: "700", fontSize: 14 },
  list: { gap: 8 },
  empty: { color: THEME.textDim, textAlign: "center", marginTop: 24 },
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: 12,
    borderRadius: 10,
    backgroundColor: THEME.bg,
    borderWidth: 1,
    borderColor: THEME.border,
  },
  rowActive: { borderColor: THEME.cyan, backgroundColor: THEME.cyanSoft },
  rowMain: { flexDirection: "row", alignItems: "center", gap: 8, flex: 1, marginRight: 8 },
  rowTitle: { color: THEME.text, fontSize: 14, flex: 1 },
});
