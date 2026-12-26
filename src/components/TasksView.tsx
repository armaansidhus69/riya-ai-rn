import React, { useState } from "react";
import { View, Text, TextInput, TouchableOpacity, FlatList, StyleSheet } from "react-native";
import { Plus, Trash2, CheckCircle2, Circle } from "lucide-react-native";
import type { Task } from "../types";
import { AI_FONTS, AI_UI } from "../theme";

interface Props {
  tasks: Task[];
  onAddTask: (title: string, priority: Task["priority"]) => void;
  onToggleTask: (id: string) => void;
  onDeleteTask: (id: string) => void;
}

export const TasksView: React.FC<Props> = ({
  tasks,
  onAddTask,
  onToggleTask,
  onDeleteTask,
}) => {
  const [title, setTitle] = useState("");
  const [priority, setPriority] = useState<Task["priority"]>("medium");

  const handleAdd = () => {
    const trimmed = title.trim();
    if (!trimmed) return;
    onAddTask(trimmed, priority);
    setTitle("");
  };

  return (
    <View style={styles.container}>
      <View style={styles.addCard}>
        <TextInput
          style={styles.input}
          placeholder="Add a new task..."
          placeholderTextColor={AI_UI.muted}
          value={title}
          onChangeText={setTitle}
          onSubmitEditing={handleAdd}
        />
        <View style={styles.priorityRow}>
          {(["low", "medium", "high"] as const).map((p) => {
            const active = priority === p;
            return (
              <TouchableOpacity
                key={p}
                style={[styles.prioPill, active && styles.prioPillActive]}
                onPress={() => setPriority(p)}
              >
                <Text style={[styles.prioText, active && styles.prioTextActive]}>
                  {p.toUpperCase()}
                </Text>
              </TouchableOpacity>
            );
          })}
          <TouchableOpacity style={styles.addBtn} onPress={handleAdd}>
            <Plus size={16} strokeWidth={1.8} color={AI_UI.primaryText} />
            <Text style={styles.addBtnText}>Add</Text>
          </TouchableOpacity>
        </View>
      </View>

      <FlatList
        data={tasks}
        keyExtractor={(t) => t.id}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.list}
        ListEmptyComponent={<Text style={styles.empty}>No tasks yet.</Text>}
        renderItem={({ item }) => (
          <View style={styles.taskRow}>
            <TouchableOpacity style={styles.taskMain} onPress={() => onToggleTask(item.id)}>
              {item.completed ? (
                <CheckCircle2 size={21} strokeWidth={1.8} color={AI_UI.accentBlue} />
              ) : (
                <Circle size={21} strokeWidth={1.8} color={AI_UI.muted} />
              )}
              <View style={styles.taskInfo}>
                <Text style={[styles.taskTitle, item.completed && styles.taskCompleted]}>
                  {item.title}
                </Text>
                <Text style={styles.taskMeta}>
                  {item.priority.toUpperCase()}
                  {item.dueTime ? ` • ${item.dueTime}` : ""}
                </Text>
              </View>
            </TouchableOpacity>
            <TouchableOpacity onPress={() => onDeleteTask(item.id)}>
              <Trash2 size={18} strokeWidth={1.8} color={AI_UI.danger} />
            </TouchableOpacity>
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
    gap: 10,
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
    fontSize: 15,
  },
  priorityRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  prioPill: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: AI_UI.pillBg,
    borderWidth: 1,
    borderColor: AI_UI.cardBorder,
  },
  prioPillActive: { borderColor: AI_UI.pillActiveBg, backgroundColor: AI_UI.pillActiveBg },
  prioText: { color: AI_UI.mutedGlass, fontSize: 11, fontFamily: AI_FONTS.semi },
  prioTextActive: { color: AI_UI.pillActiveText },
  addBtn: {
    marginLeft: "auto",
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: AI_UI.primaryBg,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
  },
  addBtnText: { color: AI_UI.primaryText, fontFamily: AI_FONTS.semi, fontSize: 13 },
  list: { gap: 10, paddingBottom: 110 },
  empty: { color: AI_UI.muted, textAlign: "center", marginTop: 40, fontFamily: AI_FONTS.regular },
  taskRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: AI_UI.cardBg,
    borderRadius: 18,
    padding: 14,
    borderWidth: 1,
    borderColor: AI_UI.cardBorder,
  },
  taskMain: { flexDirection: "row", alignItems: "center", gap: 12, flex: 1 },
  taskInfo: { flex: 1 },
  taskTitle: { color: AI_UI.textSoft, fontSize: 15, fontFamily: AI_FONTS.medium },
  taskCompleted: { textDecorationLine: "line-through", color: AI_UI.muted },
  taskMeta: { color: AI_UI.muted, fontSize: 11, fontFamily: AI_FONTS.regular, marginTop: 2 },
});
