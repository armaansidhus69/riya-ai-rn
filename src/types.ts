export interface Message {
  id: string;
  role: "user" | "assistant" | "system";
  text: string;
  spokenText?: string;
  timestamp: string;
  intent?:
    | "CHAT"
    | "ADD_TASK"
    | "SET_REMINDER"
    | "REMEMBER_FACT"
    | "FORGET_FACT"
    | "GENERATE_IMAGE"
    | "TRANSLATE"
    | "SEARCH_WEB"
    | "DEVICE_ACTION";
  taskData?: {
    title: string;
    priority?: "high" | "medium" | "low";
    dueDate?: string;
    dueTime?: string;
    recurring?: "none" | "daily" | "weekly" | "monthly";
    category?: string;
  };
  memoryData?: {
    key: string;
    value: string;
    category?: string;
    /** "save" creates or updates the fact; "delete" forgets it. */
    operation?: "save" | "delete";
  };
  imagePrompt?: {
    prompt: string;
    size?: "1K" | "2K" | "4K";
  };
  imageUrl?: string;
  deviceActionData?: {
    actionType:
      | "SEND_SMS"
      | "MAKE_CALL"
      | "SET_ALARM"
      | "CONTROL_MEDIA"
      | "LAUNCH_APP"
      | "READ_NOTIFICATIONS"
      | "TOGGLE_FLASHLIGHT"
      | "CHECK_BATTERY"
      | "VIBRATE_PHONE";
    recipient?: string;
    message?: string;
    alarmTime?: string;
    alarmLabel?: string;
    appName?: string;
    mediaCommand?: string;
    customQuery?: string;
  };
  translationData?: {
    sourceText: string;
    sourceLang: string;
    translatedText: string;
    targetLang: string;
    phonetic?: string;
    notes?: string;
  };
  attachments?: {
    name: string;
    mimeType: string;
    size: number;
    data: string; // base64
  }[];
}

export interface SubTask {
  id: string;
  title: string;
  completed: boolean;
}

export interface Task {
  id: string;
  title: string;
  description?: string;
  priority: "high" | "medium" | "low";
  dueDate?: string; // YYYY-MM-DD
  dueTime?: string; // HH:MM
  recurring: "none" | "daily" | "weekly" | "monthly";
  completed: boolean;
  createdAt: string;
  category?: string;
  notificationScheduled?: boolean;
  subtasks?: SubTask[];
}

export interface MemoryFact {
  id: string;
  key: string;
  value: string;
  category: "preference" | "project" | "personal" | "credential" | "general";
  createdAt: string;
  updatedAt: string;
  expiresAt?: string | null; // ISO YYYY-MM-DD date string
  reviewDate?: string | null; // ISO YYYY-MM-DD date string
}

export interface Conversation {
  id: string;
  userId: string;
  title: string | null;
  isArchived: boolean;
  isLegacy: boolean;
  createdAt: string;
  updatedAt: string;
  lastMessageAt: string;
}

export interface DocumentItem {
  id: string;
  name: string;
  size: number;
  mimeType: string;
  base64Data: string;
  summary?: string;
  uploadedAt: string;
}

/** Rayi's conversational personality mode. */
export type RayiPersonalityMode =
  | "friendly"
  | "chill"
  | "professional"
  | "savage"
  | "comfort";

export interface DeviceSettings {
  platform: "android" | "ios";
  voiceName: string;
  speechRate: number;
  speechPitch: number;
  speechVolume: number;
  autoSpeak: boolean;
  pinLockEnabled: boolean;
  pinCode: string;
  isUnlocked: boolean;
  language: string;
  model: "gemini-3.7-flash" | "gemini-3.6-flash" | "gemini-3.1-pro-preview" | "gemini-3.1-flash-lite";
  defaultImageSize: "1K" | "2K" | "4K";
  ironManTheme: "mark85" | "stealth" | "hulkbuster";
  soundEffects: boolean;
  chimePitch?: "high" | "normal" | "low";
  continuousWakeWord: boolean;
  wakeWordSensitivity: number;
  dailyBriefingEnabled: boolean;
  autoMorningBriefingTime: string;
  permissions: {
    sendSms: boolean;
    setAlarm: boolean;
    mediaControl: boolean;
    packageManager: boolean;
    notificationListener: boolean;
  };
  mediaState: {
    isPlaying: boolean;
    currentTrack: string;
    artist: string;
    volume: number;
  };
  personalityMode: RayiPersonalityMode;
}

export interface NotificationItem {
  id: string;
  appName: string;
  sender: string;
  text: string;
  timestamp: string;
  read: boolean;
}
