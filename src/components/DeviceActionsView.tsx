import React, { useState } from "react";
import { View, Text, TouchableOpacity, TextInput, StyleSheet, ScrollView } from "react-native";
import { PhoneCall, MessageSquare, Vibrate, Mic } from "lucide-react-native";
import { DeviceController } from "../utils/deviceControls";
import {
  isHandsFreeNativeAvailable,
  startHandsFree,
  stopHandsFree,
} from "../utils/handsFreeNative";
import { THEME } from "../theme";

export const DeviceActionsView: React.FC = () => {
  const [phone, setPhone] = useState("");
  const [smsText, setSmsText] = useState("");
  const [status, setStatus] = useState<string | null>(null);
  const [handsFreeOn, setHandsFreeOn] = useState(false);

  const handleVibrate = async () => {
    const res = await DeviceController.vibratePhone(400);
    setStatus(res.message);
  };

  const handleCall = async () => {
    const res = await DeviceController.makeCall(phone);
    setStatus(res.message);
  };

  const handleSms = async () => {
    const res = await DeviceController.sendSMS(phone, smsText);
    setStatus(res.message);
  };

  const handleToggleHandsFree = async () => {
    if (handsFreeOn) {
      const res = await stopHandsFree();
      setHandsFreeOn(false);
      setStatus(res.message);
    } else {
      const res = await startHandsFree();
      setHandsFreeOn(res.started);
      setStatus(res.message);
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Hands-Free Wake Word (Android Native)</Text>
        <Text style={styles.cardSub}>
          Native module status: {isHandsFreeNativeAvailable() ? "Available" : "Requires Dev Build"}
        </Text>
        <TouchableOpacity
          style={[styles.btn, handsFreeOn && styles.btnDanger]}
          onPress={handleToggleHandsFree}
        >
          <Mic size={18} color="#030712" />
          <Text style={styles.btnText}>
            {handsFreeOn ? "Stop Hands-Free Service" : "Start Hands-Free Service"}
          </Text>
        </TouchableOpacity>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Quick Device Actions</Text>
        <TextInput
          style={styles.input}
          placeholder="Phone number (e.g. +91...)"
          placeholderTextColor={THEME.textDim}
          keyboardType="phone-pad"
          value={phone}
          onChangeText={setPhone}
        />
        <TextInput
          style={styles.input}
          placeholder="SMS message (optional)"
          placeholderTextColor={THEME.textDim}
          value={smsText}
          onChangeText={setSmsText}
        />
        <View style={styles.row}>
          <TouchableOpacity style={styles.actionBtn} onPress={handleCall}>
            <PhoneCall size={18} color={THEME.cyan} />
            <Text style={styles.actionText}>Call</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.actionBtn} onPress={handleSms}>
            <MessageSquare size={18} color={THEME.cyan} />
            <Text style={styles.actionText}>SMS</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.actionBtn} onPress={handleVibrate}>
            <Vibrate size={18} color={THEME.cyan} />
            <Text style={styles.actionText}>Vibrate</Text>
          </TouchableOpacity>
        </View>
      </View>

      {status && (
        <View style={styles.statusBox}>
          <Text style={styles.statusText}>{status}</Text>
        </View>
      )}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: THEME.bg },
  content: { padding: 14, gap: 14 },
  card: {
    backgroundColor: THEME.surface,
    borderRadius: 14,
    padding: 14,
    borderWidth: 1,
    borderColor: THEME.border,
    gap: 10,
  },
  cardTitle: { color: THEME.text, fontSize: 15, fontWeight: "700" },
  cardSub: { color: THEME.textMuted, fontSize: 12 },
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
  row: { flexDirection: "row", gap: 10 },
  actionBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    backgroundColor: THEME.cyanSoft,
    borderWidth: 1,
    borderColor: "rgba(6, 182, 212, 0.35)",
    borderRadius: 10,
    paddingVertical: 10,
  },
  actionText: { color: THEME.cyan, fontWeight: "700", fontSize: 13 },
  btn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: THEME.cyan,
    borderRadius: 10,
    paddingVertical: 11,
  },
  btnDanger: { backgroundColor: THEME.rose },
  btnText: { color: "#030712", fontWeight: "700", fontSize: 14 },
  statusBox: {
    backgroundColor: THEME.surface,
    borderRadius: 10,
    padding: 12,
    borderWidth: 1,
    borderColor: THEME.border,
  },
  statusText: { color: THEME.emerald, fontSize: 13 },
});
