import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  FlatList,
  StyleSheet,
} from "react-native";
import { Plus, Trash2, CheckCircle2, Circle } from "lucide-react-native";
import type { Task } from "../types";
import { THEME } from "../theme";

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
          placeholderTextColor={THEME.textDim}
          value={title}
          onChangeText={setTitle}
          onSubmitEditing={handleAdd}
        />
        <View style={styles.priorityRow}>
          {(["low", "medium", "high"] as const).map((p) => (
            <TouchableOpacity
              key={p}
              style={[styles.prioPill, priority === p && styles.prioPillActive]}
              onPress={() => setPriority(p)}
            >
              <Text style={[styles.prioText, priority === p && styles.prioTextActive]}>
                {p.toUpperCase()}
              </Text>
            </TouchableOpacity>
          ))}
          <TouchableOpacity style={styles.addBtn} onPress={handleAdd}>
            <Plus size={18} color="#030712" />
            <Text style={styles.addBtnText}>Add</Text>
          </TouchableOpacity>
        </View>
      </View>

      <FlatList
        data={tasks}
        keyExtractor={(t) => t.id}
        contentContainerStyle={styles.list}
        ListEmptyComponent={<Text style={styles.empty}>No tasks yet.</Text>}
        renderItem={({ item }) => (
          <View style={styles.taskRow}>
            <TouchableOpacity style={styles.taskMain} onPress={() => onToggleTask(item.id)}>
              {item.completed ? (
                <CheckCircle2 size={22} color={THEME.emerald} />
              ) : (
                <Circle size={22} color={THEME.cyan} />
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
              <Trash2 size={18} color={THEME.rose} />
            </TouchableOpacity>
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
    gap: 10,
  },
  input: {
    backgroundColor: THEME.bg,
    borderWidth: 1,
    borderColor: THEME.border,
    borderRadius: 10,
    color: THEME.text,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 15,
  },
  priorityRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  prioPill: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: THEME.bg,
    borderWidth: 1,
    borderColor: THEME.border,
  },
  prioPillActive: { borderColor: THEME.cyan, backgroundColor: THEME.cyanSoft },
  prioText: { color: THEME.textMuted, fontSize: 11, fontWeight: "700" },
  prioTextActive: { color: THEME.cyan },
  addBtn: {
    marginLeft: "auto",
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: THEME.cyan,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 8,
  },
  addBtnText: { color: "#030712", fontWeight: "700", fontSize: 13 },
  list: { gap: 10 },
  empty: { color: THEME.textDim, textAlign: "center", marginTop: 40 },
  taskRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: THEME.surface,
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: THEME.border,
  },
  taskMain: { flexDirection: "row", alignItems: "center", gap: 12, flex: 1 },
  taskInfo: { flex: 1 },
  taskTitle: { color: THEME.text, fontSize: 15, fontWeight: "600" },
  taskCompleted: { textDecorationLine: "line-through", color: THEME.textDim },
  taskMeta: { color: THEME.textMuted, fontSize: 11, marginTop: 2 },
});
