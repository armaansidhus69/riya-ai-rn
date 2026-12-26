import React, { useState } from "react";
import { View, Text, TextInput, TouchableOpacity, FlatList, StyleSheet } from "react-native";
import { Plus, Trash2, Brain } from "lucide-react-native";
import type { MemoryFact } from "../types";
import { AI_FONTS, AI_UI } from "../theme";

interface Props {
  memories: MemoryFact[];
  onAddMemory: (key: string, value: string, category: MemoryFact["category"]) => void;
  onDeleteMemory: (id: string) => void;
}

export const MemoryView: React.FC<Props> = ({
  memories,
  onAddMemory,
  onDeleteMemory,
}) => {
  const [keyText, setKeyText] = useState("");
  const [valueText, setValueText] = useState("");

  const handleAdd = () => {
    if (!keyText.trim() || !valueText.trim()) return;
    onAddMemory(keyText.trim(), valueText.trim(), "general");
    setKeyText("");
    setValueText("");
  };

  return (
    <View style={styles.container}>
      <View style={styles.addCard}>
        <TextInput
          style={styles.input}
          placeholder="Label (e.g., Favorite Food)"
          placeholderTextColor={AI_UI.muted}
          value={keyText}
          onChangeText={setKeyText}
        />
        <TextInput
          style={styles.input}
          placeholder="Detail to remember..."
          placeholderTextColor={AI_UI.muted}
          value={valueText}
          onChangeText={setValueText}
        />
        <TouchableOpacity style={styles.addBtn} onPress={handleAdd}>
          <Plus size={17} strokeWidth={1.8} color={AI_UI.primaryText} />
          <Text style={styles.addBtnText}>Save Memory</Text>
        </TouchableOpacity>
      </View>

      <FlatList
        data={memories}
        keyExtractor={(m) => m.id}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.list}
        ListEmptyComponent={<Text style={styles.empty}>No memories saved yet.</Text>}
        renderItem={({ item }) => (
          <View style={styles.card}>
            <View style={styles.cardHeader}>
              <View style={styles.keyRow}>
                <Brain size={15} strokeWidth={1.8} color={AI_UI.accentBlue} />
                <Text style={styles.keyText}>{item.key}</Text>
              </View>
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel={`Delete ${item.key}`}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                onPress={() => onDeleteMemory(item.id)}
              >
                <Trash2 size={16} strokeWidth={1.8} color={AI_UI.danger} />
              </TouchableOpacity>
            </View>
            <Text selectable style={styles.valText}>
              {item.value}
            </Text>
            <Text style={styles.catText}>{item.category.toUpperCase()}</Text>
          </View>
        )}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "transparent", padding: 14 },
  addCard: {
    backgroundColor: AI_UI.cardBg,
    borderRadius: 18,
    padding: 14,
    borderWidth: 1,
    borderColor: AI_UI.cardBorder,
    marginBottom: 14,
    gap: 8,
  },
  input: {
    backgroundColor: AI_UI.pillBg,
    borderWidth: 1,
    borderColor: AI_UI.cardBorder,
    borderRadius: 14,
    color: AI_UI.text,
    fontFamily: AI_FONTS.regular,
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 14,
  },
  addBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    backgroundColor: AI_UI.primaryBg,
    paddingVertical: 11,
    borderRadius: 999,
    marginTop: 2,
  },
  addBtnText: { color: AI_UI.primaryText, fontFamily: AI_FONTS.semi, fontSize: 14 },
  list: { gap: 10, paddingBottom: 110 },
  empty: { color: AI_UI.muted, textAlign: "center", marginTop: 40, fontFamily: AI_FONTS.regular },
  card: {
    backgroundColor: AI_UI.cardBg,
    borderRadius: 18,
    padding: 14,
    borderWidth: 1,
    borderColor: AI_UI.cardBorder,
  },
  cardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 6,
  },
  keyRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  keyText: { color: AI_UI.accentBlue, fontFamily: AI_FONTS.semi, fontSize: 14 },
  valText: { color: AI_UI.textSoft, fontSize: 14, fontFamily: AI_FONTS.regular, lineHeight: 20 },
  catText: { color: AI_UI.muted, fontSize: 10, marginTop: 6, fontFamily: AI_FONTS.semi },
});
