import { Linking, Platform, Vibration } from "react-native";
import * as Battery from "expo-battery";
import { logger } from "./logger";

export interface DeviceActionResult {
  success: boolean;
  message: string;
  details?: any;
}

export const DeviceController = {
  isAndroid: () => Platform.OS === "android",
  isIOS: () => Platform.OS === "ios",
  isMobile: () => Platform.OS === "android" || Platform.OS === "ios",

  vibratePhone: async (durationMs: number = 300): Promise<DeviceActionResult> => {
    try {
      Vibration.vibrate(durationMs);
      logger.info("device.vibrate", { durationMs });
      return { success: true, message: `Vibrated for ${durationMs}ms.` };
    } catch (err: any) {
      logger.error("device.vibrate_failed", err);
      return { success: false, message: err?.message || "Vibration failed." };
    }
  },

  makeCall: async (phoneNumber: string): Promise<DeviceActionResult> => {
    const clean = phoneNumber.replace(/[^\d+]/g, "");
    if (!clean) return { success: false, message: "No valid phone number provided." };
    try {
      await Linking.openURL(`tel:${clean}`);
      logger.info("device.make_call");
      return { success: true, message: `Opening dialer for ${clean}.` };
    } catch (err: any) {
      logger.error("device.make_call_failed", err);
      return { success: false, message: err?.message || "Failed to open dialer." };
    }
  },

  sendSMS: async (recipient: string, message: string): Promise<DeviceActionResult> => {
    const clean = recipient.replace(/[^\d+]/g, "");
    const sep = Platform.OS === "ios" ? "&" : "?";
    const url = `sms:${clean}${message ? `${sep}body=${encodeURIComponent(message)}` : ""}`;
    try {
      await Linking.openURL(url);
      logger.info("device.send_sms");
      return { success: true, message: `Opening SMS composer for ${recipient}.` };
    } catch (err: any) {
      logger.error("device.send_sms_failed", err);
      return { success: false, message: err?.message || "Failed to open SMS." };
    }
  },

  openUrl: async (url: string): Promise<DeviceActionResult> => {
    try {
      await Linking.openURL(url);
      logger.info("device.open_url");
      return { success: true, message: `Opened ${url}` };
    } catch (err: any) {
      logger.error("device.open_url_failed", err);
      return { success: false, message: err?.message || "Failed to open URL." };
    }
  },

  checkBattery: async (): Promise<DeviceActionResult> => {
    try {
      const [level, state] = await Promise.all([
        Battery.getBatteryLevelAsync(),
        Battery.getBatteryStateAsync(),
      ]);
      const pct = level >= 0 ? Math.round(level * 100) : null;
      const charging =
        state === Battery.BatteryState.CHARGING || state === Battery.BatteryState.FULL;
      logger.info("device.check_battery", { pct, charging });
      return {
        success: true,
        message:
          pct !== null
            ? `Battery is at ${pct}%${charging ? " (Charging)" : ""}.`
            : "Battery level unavailable on this device.",
        details: { pct, charging },
      };
    } catch (err: any) {
      logger.error("device.check_battery_failed", err);
      return { success: false, message: err?.message || "Failed to read battery." };
    }
  },

  setAlarm: async (alarmTime: string, label: string = "Riya Alarm"): Promise<DeviceActionResult> => {
    try {
      if (Platform.OS === "android") {
        const [hStr, mStr] = alarmTime.split(":");
        const hour = Math.max(0, Math.min(23, parseInt(hStr || "8", 10) || 8));
        const minutes = Math.max(0, Math.min(59, parseInt(mStr || "0", 10) || 0));
        await Linking.sendIntent("android.intent.action.SET_ALARM", [
          { key: "android.intent.extra.alarm.HOUR", value: hour },
          { key: "android.intent.extra.alarm.MINUTES", value: minutes },
          { key: "android.intent.extra.alarm.MESSAGE", value: label },
        ]);
        logger.info("device.set_alarm", { hour, minutes });
        return { success: true, message: `Alarm set for ${String(hour).padStart(2, "0")}:${String(minutes).padStart(2, "0")}.` };
      }
      return { success: false, message: "System alarm intent is Android-only." };
    } catch (err: any) {
      logger.error("device.set_alarm_failed", err);
      return { success: false, message: err?.message || "Failed to open alarm app." };
    }
  },
};
