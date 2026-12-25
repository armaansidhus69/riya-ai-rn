import { Linking, Platform, Vibration } from "react-native";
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
};
