import React, { useState } from "react";
import { View, Text, TouchableOpacity, TextInput, StyleSheet, ScrollView } from "react-native";
import { PhoneCall, MessageSquare, Vibrate, Mic, Battery, AlarmClock } from "lucide-react-native";
import { DeviceController } from "../utils/deviceControls";
import {
  isHandsFreeNativeAvailable,
  startHandsFree,
  stopHandsFree,
} from "../utils/handsFreeNative";
import { AI_FONTS, AI_UI } from "../theme";

export const DeviceActionsView: React.FC = () => {
  const [phone, setPhone] = useState("");
  const [smsText, setSmsText] = useState("");
  const [alarmTime, setAlarmTime] = useState("07:30");
  const [status, setStatus] = useState<string | null>(null);
  const [handsFreeOn, setHandsFreeOn] = useState(false);

  const handleVibrate = async () => {
    const res = await DeviceController.vibratePhone(400);
    setStatus(res.message);
  };

  const handleBattery = async () => {
    const res = await DeviceController.checkBattery();
    setStatus(res.message);
  };

  const handleAlarm = async () => {
    const res = await DeviceController.setAlarm(alarmTime, "Riya AI Alarm");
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
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
    >
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Hands-Free Wake Word (Android Native)</Text>
        <Text style={styles.cardSub}>
          Native module status: {isHandsFreeNativeAvailable() ? "Available" : "Requires Dev Build"}
        </Text>
        <TouchableOpacity
          style={[styles.btn, handsFreeOn && styles.btnDanger]}
          onPress={handleToggleHandsFree}
        >
          <Mic
            size={18}
            strokeWidth={1.8}
            color={handsFreeOn ? "#FFFFFF" : AI_UI.primaryText}
          />
          <Text style={[styles.btnText, handsFreeOn && { color: "#FFFFFF" }]}>
            {handsFreeOn ? "Stop Hands-Free Service" : "Start Hands-Free Service"}
          </Text>
        </TouchableOpacity>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Quick Device Actions</Text>
        <TextInput
          style={styles.input}
          placeholder="Phone number (e.g. +91...)"
          placeholderTextColor={AI_UI.muted}
          keyboardType="phone-pad"
          value={phone}
          onChangeText={setPhone}
        />
        <TextInput
          style={styles.input}
          placeholder="SMS message (optional)"
          placeholderTextColor={AI_UI.muted}
          value={smsText}
          onChangeText={setSmsText}
        />
        <View style={styles.row}>
          <TouchableOpacity style={styles.actionBtn} onPress={handleCall}>
            <PhoneCall size={17} strokeWidth={1.8} color={AI_UI.text} />
            <Text style={styles.actionText}>Call</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.actionBtn} onPress={handleSms}>
            <MessageSquare size={17} strokeWidth={1.8} color={AI_UI.text} />
            <Text style={styles.actionText}>SMS</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.actionBtn} onPress={handleVibrate}>
            <Vibrate size={17} strokeWidth={1.8} color={AI_UI.text} />
            <Text style={styles.actionText}>Vibrate</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.actionBtn} onPress={handleBattery}>
            <Battery size={17} strokeWidth={1.8} color={AI_UI.text} />
            <Text style={styles.actionText}>Battery</Text>
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.card}>
        <Text style={styles.cardTitle}>Set Alarm (HH:MM)</Text>
        <View style={styles.row}>
          <TextInput
            style={[styles.input, { flex: 1 }]}
            placeholder="07:30"
            placeholderTextColor={AI_UI.muted}
            value={alarmTime}
            onChangeText={setAlarmTime}
          />
          <TouchableOpacity style={styles.actionBtn} onPress={handleAlarm}>
            <AlarmClock size={17} strokeWidth={1.8} color={AI_UI.text} />
            <Text style={styles.actionText}>Set Alarm</Text>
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
  container: { flex: 1, backgroundColor: "transparent" },
  content: { padding: 14, gap: 14, paddingBottom: 110 },
  card: {
    backgroundColor: AI_UI.cardBg,
    borderRadius: 18,
    padding: 14,
    borderWidth: 1,
    borderColor: AI_UI.cardBorder,
    gap: 10,
  },
  cardTitle: { color: AI_UI.text, fontSize: 15, fontFamily: AI_FONTS.semi },
  cardSub: { color: AI_UI.muted, fontSize: 12, fontFamily: AI_FONTS.regular },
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
  row: { flexDirection: "row", gap: 10 },
  actionBtn: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    backgroundColor: AI_UI.pillBg,
    borderWidth: 1,
    borderColor: AI_UI.border,
    borderRadius: 999,
    paddingVertical: 10,
  },
  actionText: { color: AI_UI.text, fontFamily: AI_FONTS.semi, fontSize: 13 },
  btn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    backgroundColor: AI_UI.primaryBg,
    borderRadius: 999,
    paddingVertical: 12,
  },
  btnDanger: { backgroundColor: AI_UI.danger },
  btnText: { color: AI_UI.primaryText, fontFamily: AI_FONTS.semi, fontSize: 14 },
  statusBox: {
    backgroundColor: AI_UI.cardBg,
    borderRadius: 14,
    padding: 12,
    borderWidth: 1,
    borderColor: AI_UI.cardBorder,
  },
  statusText: { color: AI_UI.accentBlue, fontSize: 13, fontFamily: AI_FONTS.mono },
});
