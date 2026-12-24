import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  FlatList,
  StyleSheet,
} from "react-native";
import { Plus, Trash2, Brain } from "lucide-react-native";
import type { MemoryFact } from "../types";
import { THEME } from "../theme";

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
          placeholderTextColor={THEME.textDim}
          value={keyText}
          onChangeText={setKeyText}
        />
        <TextInput
          style={styles.input}
          placeholder="Detail to remember..."
          placeholderTextColor={THEME.textDim}
          value={valueText}
          onChangeText={setValueText}
        />
        <TouchableOpacity style={styles.addBtn} onPress={handleAdd}>
          <Plus size={18} color="#030712" />
          <Text style={styles.addBtnText}>Save Memory</Text>
        </TouchableOpacity>
      </View>

      <FlatList
        data={memories}
        keyExtractor={(m) => m.id}
        contentContainerStyle={styles.list}
        ListEmptyComponent={<Text style={styles.empty}>No memories saved yet.</Text>}
        renderItem={({ item }) => (
          <View style={styles.card}>
            <View style={styles.cardHeader}>
              <View style={styles.keyRow}>
                <Brain size={15} color={THEME.cyan} />
                <Text style={styles.keyText}>{item.key}</Text>
              </View>
              <TouchableOpacity onPress={() => onDeleteMemory(item.id)}>
                <Trash2 size={16} color={THEME.rose} />
              </TouchableOpacity>
            </View>
            <Text style={styles.valText}>{item.value}</Text>
            <Text style={styles.catText}>{item.category.toUpperCase()}</Text>
          </View>
        )}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: THEME.bg, padding: 14 },
  addCard: {
    backgroundColor: THEME.surface,
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: THEME.border,
    marginBottom: 14,
    gap: 8,
  },
  input: {
    backgroundColor: THEME.bg,
    borderWidth: 1,
    borderColor: THEME.border,
    borderRadius: 10,
    color: THEME.text,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
  },
  addBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    backgroundColor: THEME.cyan,
    paddingVertical: 10,
    borderRadius: 10,
  },
  addBtnText: { color: "#030712", fontWeight: "700", fontSize: 14 },
  list: { gap: 10 },
  empty: { color: THEME.textDim, textAlign: "center", marginTop: 40 },
  card: {
    backgroundColor: THEME.surface,
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: THEME.border,
  },
  cardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 6,
  },
  keyRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  keyText: { color: THEME.cyan, fontWeight: "700", fontSize: 14 },
  valText: { color: THEME.text, fontSize: 14, lineHeight: 20 },
  catText: { color: THEME.textDim, fontSize: 10, marginTop: 6, fontWeight: "700" },
});
