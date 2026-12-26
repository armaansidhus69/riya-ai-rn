import React, { useEffect, useState, useCallback, useRef } from "react";
import { StatusBar } from "expo-status-bar";
import { ActivityIndicator, StyleSheet, View } from "react-native";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import AsyncStorage from "@react-native-async-storage/async-storage";
import {
  useFonts,
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
} from "@expo-google-fonts/inter";

import type {
  Conversation,
  DeviceSettings,
  MemoryFact,
  Message,
  Task,
} from "./src/types";
import { THEME } from "./src/theme";
import { getApiUrl, getCustomGeminiApiKey, loadRuntimeConfig } from "./src/config";
import { chatWithGeminiDirect } from "./src/utils/geminiDirect";
import {
  isAuthConfigured,
  maybeAuthedFetch,
  onAuthChange,
  signOut,
  type AuthUser,
} from "./src/utils/auth";
import { logAuthDiagnostics } from "./src/utils/authDiagnostics";
import { createRequestId, logger } from "./src/utils/logger";
import {
  deleteMemoryFromCloud,
  deleteTaskFromCloud,
  pushMemoryToCloud,
  pushTaskToCloud,
  syncFromCloud,
} from "./src/utils/cloudSync";
import { SpeechController, soundFX } from "./src/utils/audio";
import { DeviceController } from "./src/utils/deviceControls";
import { retrieveMemories } from "./src/utils/memory";
import { detectMood } from "./src/utils/mood";
import {
  addHandsFreeListener,
  isHandsFreeRunning,
  pauseHandsFree,
  resumeHandsFree,
  startHandsFree,
  stopHandsFree,
} from "./src/utils/handsFreeNative";

import { AuthScreen } from "./src/components/AuthScreen";
import { PinLockScreen } from "./src/components/PinLockScreen";
import { HeaderHUD } from "./src/components/HeaderHUD";
import { BottomNavBar, type ActiveTab } from "./src/components/BottomNavBar";
import { ChatView } from "./src/components/ChatView";
import { TasksView } from "./src/components/TasksView";
import { MemoryView } from "./src/components/MemoryView";
import { TranslatorView } from "./src/components/TranslatorView";
import { DeviceActionsView } from "./src/components/DeviceActionsView";
import { SettingsModal } from "./src/components/SettingsModal";
import { ChatHistorySidebar } from "./src/components/ChatHistorySidebar";
import { ActiveCallModal } from "./src/components/ActiveCallModal";
import { ImageGenModal } from "./src/components/ImageGenModal";
import { WebDocsView } from "./src/components/WebDocsView";
import { AmbientBackdrop } from "./src/components/AmbientBackdrop";

const DEFAULT_SETTINGS: DeviceSettings = {
  platform: "android",
  voiceName: "",
  speechRate: 1.0,
  speechPitch: 1.05,
  speechVolume: 1.0,
  autoSpeak: true,
  pinLockEnabled: false,
  pinCode: "0000",
  isUnlocked: true,
  language: "en-US",
  model: "gemini-3.7-flash",
  defaultImageSize: "2K",
  ironManTheme: "mark85",
  soundEffects: true,
  chimePitch: "normal",
  continuousWakeWord: false,
  wakeWordSensitivity: 60,
  dailyBriefingEnabled: true,
  autoMorningBriefingTime: "08:00",
  permissions: {
    sendSms: true,
    setAlarm: true,
    mediaControl: true,
    packageManager: true,
    notificationListener: true,
  },
  mediaState: {
    isPlaying: false,
    currentTrack: "Chill Beats & Lo-Fi Vibes",
    artist: "Riya's Playlist",
    volume: 75,
  },
  personalityMode: "friendly",
};

const STORAGE_KEYS = {
  TASKS: "jarvis_tasks",
  MEMORIES: "jarvis_memories",
  SETTINGS: "jarvis_settings",
  MESSAGES: "jarvis_messages",
  CONVERSATIONS: "jarvis_conversations",
};

// Global unhandled JS exception handler
const defaultErrorHandler = (globalThis as any).ErrorUtils?.getGlobalHandler?.();
(globalThis as any).ErrorUtils?.setGlobalHandler?.((error: unknown, isFatal?: boolean) => {
  logger.fatal("js.unhandled_exception", error, { isFatal: Boolean(isFatal) });
  if (typeof defaultErrorHandler === "function") {
    defaultErrorHandler(error, isFatal);
  }
});

export default function App() {
  const [fontsLoaded] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
  });
  const [authReady, setAuthReady] = useState(false);
  const [authUser, setAuthUser] = useState<AuthUser | null>(null);
  const [guestMode, setGuestMode] = useState(false);

  const [activeTab, setActiveTab] = useState<ActiveTab>("chat");
  const [settings, setSettings] = useState<DeviceSettings>(DEFAULT_SETTINGS);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [memories, setMemories] = useState<MemoryFact[]>([]);
  const [messages, setMessages] = useState<Message[]>([]);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeConversationId, setActiveConversationId] = useState<string | null>(null);

  const [isLoading, setIsLoading] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [handsFreeActive, setHandsFreeActive] = useState(false);
  const [isPinUnlocked, setIsPinUnlocked] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [showCall, setShowCall] = useState(false);
  const [showImageGen, setShowImageGen] = useState(false);

  // Boot auth & diagnostics
  useEffect(() => {
    logger.info("app.boot");
    loadRuntimeConfig().catch((err) => logger.warn("app.config_load_failed", undefined, { err }));
    logAuthDiagnostics().catch((err) => logger.warn("auth.diagnostics_failed", undefined, { err }));
    if (!isAuthConfigured) {
      setAuthReady(true);
      return;
    }
    const unsub = onAuthChange((user) => {
      setAuthUser(user);
      setAuthReady(true);
    });
    return unsub;
  }, []);

  // Load persisted local state
  useEffect(() => {
    (async () => {
      try {
        const [t, m, s, msgs, convs] = await Promise.all([
          AsyncStorage.getItem(STORAGE_KEYS.TASKS),
          AsyncStorage.getItem(STORAGE_KEYS.MEMORIES),
          AsyncStorage.getItem(STORAGE_KEYS.SETTINGS),
          AsyncStorage.getItem(STORAGE_KEYS.MESSAGES),
          AsyncStorage.getItem(STORAGE_KEYS.CONVERSATIONS),
        ]);
        if (t) setTasks(JSON.parse(t));
        if (m) setMemories(JSON.parse(m));
        if (s) setSettings((prev) => ({ ...prev, ...JSON.parse(s) }));
        if (msgs) setMessages(JSON.parse(msgs));
        if (convs) setConversations(JSON.parse(convs));
      } catch (err) {
        logger.error("storage.boot_load_failed", err);
      }
    })();
  }, []);

  // Cloud sync when authenticated user signs in
  useEffect(() => {
    if (!authUser) return;
    syncFromCloud(tasksRef.current, memoriesRef.current, conversations).then((res) => {
      if (res.tasks) persistTasks(res.tasks);
      if (res.memories) persistMemories(res.memories);
      if (res.conversations) persistConversations(res.conversations);
    });
  }, [authUser?.id]);

  const persistTasks = useCallback((next: Task[]) => {
    tasksRef.current = next;
    setTasks(next);
    AsyncStorage.setItem(STORAGE_KEYS.TASKS, JSON.stringify(next)).catch((err) =>
      logger.warn("storage.save_failed", { key: STORAGE_KEYS.TASKS }, { err })
    );
  }, []);

  const persistMemories = useCallback((next: MemoryFact[]) => {
    memoriesRef.current = next;
    setMemories(next);
    AsyncStorage.setItem(STORAGE_KEYS.MEMORIES, JSON.stringify(next)).catch((err) =>
      logger.warn("storage.save_failed", { key: STORAGE_KEYS.MEMORIES }, { err })
    );
  }, []);

  const persistMessages = useCallback(
    (next: Message[]) => {
      messagesRef.current = next;
      setMessages(next);
      AsyncStorage.setItem(STORAGE_KEYS.MESSAGES, JSON.stringify(next)).catch((err) =>
        logger.warn("storage.save_failed", { key: STORAGE_KEYS.MESSAGES }, { err })
      );
      if (activeConversationId) {
        AsyncStorage.setItem(`jarvis_conv_${activeConversationId}`, JSON.stringify(next)).catch(
          (err) => logger.warn("storage.save_failed", { key: "conversation" }, { err })
        );
      }
    },
    [activeConversationId]
  );

  const persistConversations = useCallback((next: Conversation[]) => {
    setConversations(next);
    AsyncStorage.setItem(STORAGE_KEYS.CONVERSATIONS, JSON.stringify(next)).catch((err) =>
      logger.warn("storage.save_failed", { key: STORAGE_KEYS.CONVERSATIONS }, { err })
    );
  }, []);

  const messagesRef = useRef<Message[]>(messages);
  const tasksRef = useRef<Task[]>(tasks);
  const memoriesRef = useRef<MemoryFact[]>(memories);
  messagesRef.current = messages;
  tasksRef.current = tasks;
  memoriesRef.current = memories;

  const updateSettings = useCallback((patch: Partial<DeviceSettings>) => {
    if (patch.pinLockEnabled === true) {
      // Do not lock the user out immediately while they are in Settings
      setIsPinUnlocked(true);
    }
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      AsyncStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(next)).catch((err) =>
        logger.warn("storage.save_failed", { key: STORAGE_KEYS.SETTINGS }, { err })
      );
      return next;
    });
    logger.info("settings.updated", { keys: Object.keys(patch) });
  }, []);

  const handsFreeActiveRef = useRef(handsFreeActive);
  handsFreeActiveRef.current = handsFreeActive;

  const handleSpeak = useCallback(
    (text: string) => {
      setIsSpeaking(true);
      if (handsFreeActiveRef.current) {
        pauseHandsFree().catch((err) => logger.warn("handsfree.pause_failed", undefined, { err }));
      }
      SpeechController.speak(text, {
        rate: settings.speechRate,
        pitch: settings.speechPitch,
        volume: settings.speechVolume,
        lang: settings.language,
        voiceName: settings.voiceName,
        onEnd: () => {
          setIsSpeaking(false);
          if (handsFreeActiveRef.current) {
            setTimeout(() => {
              resumeHandsFree().catch((err) =>
                logger.warn("handsfree.resume_failed", undefined, { err })
              );
            }, 350);
          }
        },
      }).catch((err) => {
        logger.warn("speech.speak_failed", undefined, { err });
        setIsSpeaking(false);
        if (handsFreeActiveRef.current) {
          resumeHandsFree().catch((e) => logger.warn("handsfree.resume_failed", undefined, { err: e }));
        }
      });
    },
    [settings]
  );

  const handleStopSpeaking = useCallback(() => {
    SpeechController.stop();
    setIsSpeaking(false);
    if (handsFreeActiveRef.current) {
      resumeHandsFree().catch((err) => logger.warn("handsfree.resume_failed", undefined, { err }));
    }
  }, []);

  const handleSendMessage = useCallback(
    async (text: string) => {
      const requestId = createRequestId();
      const startedAt = Date.now();
      const nowTime = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
      const userMsg: Message = {
        id: `${Date.now()}-u`,
        role: "user",
        text,
        timestamp: nowTime,
      };
      const updatedMsgs = [...messagesRef.current, userMsg];
      persistMessages(updatedMsgs);
      soundFX.playMessage(settings.soundEffects);
      setIsLoading(true);

      try {
        const mood = detectMood(text);
        const currentMemories = memoriesRef.current;
        const currentTasks = tasksRef.current;
        const retrieval = retrieveMemories(text, currentMemories, {
          priorUserTurns: updatedMsgs
            .slice(-6)
            .filter((m) => m.role === "user")
            .map((m) => m.text),
        });
        const selectedMemories = retrieval.selected.map((s) => s.memory);

        const customKey = getCustomGeminiApiKey();
        const data: any = customKey
          ? await chatWithGeminiDirect({
              apiKey: customKey,
              model: settings.model,
              message: text,
              history: updatedMsgs.slice(-12).map((m) => ({ role: m.role, text: m.text })),
              memories: selectedMemories,
              personalityMode: settings.personalityMode,
              mood: mood.mood,
              requestId,
            })
          : await maybeAuthedFetch(
              getApiUrl("/api/chat"),
              {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                  message: text,
                  history: updatedMsgs.slice(-12).map((m) => ({ role: m.role, text: m.text })),
                  memories: selectedMemories,
                  tasks: currentTasks,
                  personalityMode: settings.personalityMode,
                  mood: mood.mood,
                  model: settings.model,
                  conversationId: activeConversationId,
                }),
              },
              requestId
            );

        logger.info(
          "chat.turn_complete",
          { intent: data?.intent || "CHAT", model: settings.model },
          { requestId, durationMs: Date.now() - startedAt }
        );

        const replyText = data?.reply || data?.text || "I didn't catch that. Try again.";
        const assistantMsg: Message = {
          id: `${Date.now()}-a`,
          role: "assistant",
          text: replyText,
          spokenText: data?.spokenText,
          intent: data?.intent || "CHAT",
          imageUrl: data?.imageUrl,
          timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        };

        persistMessages([...messagesRef.current, assistantMsg]);

        // Handle structured intents returned by backend
        if ((data?.intent === "ADD_TASK" || data?.intent === "SET_REMINDER") && data?.taskData?.title) {
          const newTask: Task = {
            id: `${Date.now()}`,
            title: data.taskData.title,
            priority: data.taskData.priority || "medium",
            dueDate: data.taskData.dueDate,
            dueTime: data.taskData.dueTime,
            recurring: data.taskData.recurring || "none",
            completed: false,
            createdAt: nowTime,
          };
          persistTasks([newTask, ...tasksRef.current]);
        } else if (data?.intent === "REMEMBER_FACT" && data?.memoryData?.key) {
          if (data.memoryData.operation === "delete") {
            const targetKey = String(data.memoryData.key).toLowerCase();
            persistMemories(
              memoriesRef.current.filter((m) => m.key.toLowerCase() !== targetKey)
            );
          } else {
            const fact: MemoryFact = {
              id: `${Date.now()}`,
              key: data.memoryData.key,
              value: data.memoryData.value,
              category: (data.memoryData.category as MemoryFact["category"]) || "general",
              createdAt: nowTime,
              updatedAt: nowTime,
            };
            persistMemories([fact, ...memoriesRef.current]);
          }
        } else if (data?.intent === "FORGET_FACT" && data?.memoryData?.key) {
          const targetKey = String(data.memoryData.key).toLowerCase();
          persistMemories(
            memoriesRef.current.filter((m) => m.key.toLowerCase() !== targetKey)
          );
        } else if (data?.intent === "DEVICE_ACTION" && data?.deviceActionData) {
          const act = data.deviceActionData;
          if (act.actionType === "MAKE_CALL" && act.recipient) {
            DeviceController.makeCall(act.recipient).catch((err) =>
              logger.warn("device.action_failed", { actionType: "MAKE_CALL" }, { err })
            );
          } else if (act.actionType === "SEND_SMS" && act.recipient) {
            DeviceController.sendSMS(act.recipient, act.message || "").catch((err) =>
              logger.warn("device.action_failed", { actionType: "SEND_SMS" }, { err })
            );
          } else if (act.actionType === "VIBRATE_PHONE") {
            DeviceController.vibratePhone().catch((err) =>
              logger.warn("device.action_failed", { actionType: "VIBRATE_PHONE" }, { err })
            );
          }
        }

        if (settings.autoSpeak) {
          handleSpeak(data?.spokenText || replyText);
        }
      } catch (err: any) {
        logger.error("chat.turn_failed", err, { model: settings.model }, { requestId, durationMs: Date.now() - startedAt });
        const errMsg: Message = {
          id: `${Date.now()}-e`,
          role: "assistant",
          text: `Connection error: ${err?.message || "Could not reach Riya backend."}`,
          timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        };
        persistMessages([...messagesRef.current, errMsg]);
        soundFX.playError(settings.soundEffects);
      } finally {
        setIsLoading(false);
      }
    },
    [
      settings,
      activeConversationId,
      persistMessages,
      persistTasks,
      persistMemories,
      handleSpeak,
    ]
  );

  // Sync & listen for native wake-word events if compiled with Android native module
  useEffect(() => {
    isHandsFreeRunning()
      .then(setHandsFreeActive)
      .catch((err) => logger.warn("handsfree.status_check_failed", undefined, { err }));

    const unsubWake = addHandsFreeListener("wakeDetected", (evt) => {
      const cmd = String(evt?.command || "").trim();
      const normalized = cmd.toLowerCase().replace(/[.,!?;:]/g, "").trim();
      if (/^(?:please\s+)?stop(?:\s+(?:riya|rayi|jarvis|please))?$|^(?:hey\s+)?(?:riya|rayi|jarvis)\s+stop$|^(?:be\s+quiet|quiet|shut\s+up|cancel)$/i.test(normalized)) {
        handleStopSpeaking();
        return;
      }
      soundFX.playWake(settings.soundEffects);
      if (cmd) {
        handleSendMessage(cmd);
      }
    });
    const unsubStart = addHandsFreeListener("serviceStarted", () => {
      logger.info("handsfree.service_started");
      setHandsFreeActive(true);
    });
    const unsubStop = addHandsFreeListener("serviceStopped", () => {
      logger.info("handsfree.service_stopped");
      setHandsFreeActive(false);
    });
    const unsubErr = addHandsFreeListener("serviceError", (errData) => {
      logger.error("handsfree.service_error", errData?.message || "Unknown service error", {
        state: errData?.state,
      });
      setHandsFreeActive(false);
    });

    return () => {
      unsubWake();
      unsubStart();
      unsubStop();
      unsubErr();
    };
  }, [handleSendMessage, handleStopSpeaking, settings.soundEffects]);

  const handleToggleHandsFree = useCallback(async () => {
    if (handsFreeActive) {
      await stopHandsFree();
      setHandsFreeActive(false);
      return;
    }
    const res = await startHandsFree();
    setHandsFreeActive(res.started);
    if (!res.started) {
      const infoMsg: Message = {
        id: `${Date.now()}-hf`,
        role: "assistant",
        text: res.message,
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      };
      persistMessages([...messagesRef.current, infoMsg]);
    }
  }, [handsFreeActive, persistMessages]);

  if (!authReady || !fontsLoaded) {
    return (
      <SafeAreaProvider>
        <View style={styles.loader}>
          <ActivityIndicator size="large" color={THEME.cyan} />
        </View>
      </SafeAreaProvider>
    );
  }

  if (!authUser && !guestMode) {
    return (
      <SafeAreaProvider>
        <View style={styles.safe}>
          <AmbientBackdrop />
          <StatusBar style="light" />
          <AuthScreen
            onAuthenticated={(u) => setAuthUser(u)}
            onContinueOffline={() => setGuestMode(true)}
          />
        </View>
      </SafeAreaProvider>
    );
  }

  if (settings.pinLockEnabled && !isPinUnlocked) {
    return (
      <SafeAreaProvider>
        <StatusBar style="light" />
        <PinLockScreen
          expectedPin={settings.pinCode || "0000"}
          onUnlock={() => setIsPinUnlocked(true)}
        />
      </SafeAreaProvider>
    );
  }

  const pendingTasksCount = tasks.filter((t) => !t.completed).length;

  return (
    <SafeAreaProvider>
      <SafeAreaView style={styles.safe} edges={["top", "bottom"]}>
        <AmbientBackdrop />
        <StatusBar style="light" />
        <HeaderHUD
          personalityMode={settings.personalityMode}
          autoSpeak={settings.autoSpeak}
          isSpeaking={isSpeaking}
          onToggleAutoSpeak={() => updateSettings({ autoSpeak: !settings.autoSpeak })}
          onOpenCall={() => {
            logger.info("call.started");
            setShowCall(true);
          }}
          onOpenHistory={() => setShowHistory(true)}
          onOpenSettings={() => setShowSettings(true)}
        />

        <View style={styles.main}>
          {activeTab === "chat" && (
            <ChatView
              messages={messages}
              isLoading={isLoading}
              isSpeaking={isSpeaking}
              handsFreeActive={handsFreeActive}
              language={settings.language}
              onToggleHandsFree={handleToggleHandsFree}
              onOpenImageGen={() => setShowImageGen(true)}
              onSendMessage={handleSendMessage}
              onSpeakMessage={handleSpeak}
              onStopSpeaking={handleStopSpeaking}
            />
          )}
          {activeTab === "tasks" && (
            <TasksView
              tasks={tasks}
              onAddTask={(title, priority) => {
                logger.info("task.created", { priority });
                const newTask: Task = {
                  id: `${Date.now()}`,
                  title,
                  priority,
                  recurring: "none",
                  completed: false,
                  createdAt: new Date().toLocaleTimeString([], {
                    hour: "2-digit",
                    minute: "2-digit",
                  }),
                };
                persistTasks([newTask, ...tasks]);
                pushTaskToCloud(newTask);
              }}
              onToggleTask={(id) => {
                logger.info("task.toggled", { id });
                const updated = tasks.map((t) =>
                  t.id === id ? { ...t, completed: !t.completed } : t
                );
                persistTasks(updated);
                const target = updated.find((t) => t.id === id);
                if (target) pushTaskToCloud(target);
              }}
              onDeleteTask={(id) => {
                logger.info("task.deleted", { id });
                persistTasks(tasks.filter((t) => t.id !== id));
                deleteTaskFromCloud(id);
              }}
            />
          )}
          {activeTab === "memory" && (
            <MemoryView
              memories={memories}
              onAddMemory={(key, value, category) => {
                logger.info("memory.created", { category });
                const now = new Date().toISOString();
                const fact: MemoryFact = {
                  id: `${Date.now()}`,
                  key,
                  value,
                  category,
                  createdAt: now,
                  updatedAt: now,
                };
                persistMemories([fact, ...memories]);
                pushMemoryToCloud(fact);
              }}
              onDeleteMemory={(id) => {
                logger.info("memory.deleted", { id });
                persistMemories(memories.filter((m) => m.id !== id));
                deleteMemoryFromCloud(id);
              }}
            />
          )}
          {activeTab === "translator" && <TranslatorView />}
          {activeTab === "docs" && (
            <WebDocsView
              onAskInChat={(prompt) => {
                setActiveTab("chat");
                handleSendMessage(prompt);
              }}
            />
          )}
          {activeTab === "devices" && <DeviceActionsView />}
        </View>

        <BottomNavBar
          activeTab={activeTab}
          onSelectTab={setActiveTab}
          pendingTasksCount={pendingTasksCount}
        />

        <SettingsModal
          visible={showSettings}
          settings={settings}
          userEmail={authUser?.email}
          onClose={() => setShowSettings(false)}
          onUpdateSettings={updateSettings}
          onSignOut={async () => {
            await signOut();
            setAuthUser(null);
            setGuestMode(false);
            setShowSettings(false);
          }}
        />

        <ChatHistorySidebar
          visible={showHistory}
          conversations={conversations}
          activeId={activeConversationId}
          onClose={() => setShowHistory(false)}
          onSelect={async (id) => {
            setActiveConversationId(id);
            try {
              const raw = await AsyncStorage.getItem(`jarvis_conv_${id}`);
              const loaded: Message[] = raw ? JSON.parse(raw) : [];
              messagesRef.current = loaded;
              setMessages(loaded);
              AsyncStorage.setItem(STORAGE_KEYS.MESSAGES, JSON.stringify(loaded)).catch((err) =>
                logger.warn("storage.save_failed", { key: STORAGE_KEYS.MESSAGES }, { err })
              );
            } catch (err) {
              logger.warn("storage.conversation_load_failed", { id }, { err });
            }
          }}
          onNewChat={() => {
            if (messagesRef.current.length > 0 && !activeConversationId) {
              const newId = `conv-${Date.now()}`;
              const firstUser = messagesRef.current.find((m) => m.role === "user")?.text || "Chat";
              const nowIso = new Date().toISOString();
              const conv: Conversation = {
                id: newId,
                userId: authUser?.id || "local",
                title: firstUser.slice(0, 42),
                isArchived: false,
                isLegacy: false,
                createdAt: nowIso,
                updatedAt: nowIso,
                lastMessageAt: nowIso,
              };
              AsyncStorage.setItem(
                `jarvis_conv_${newId}`,
                JSON.stringify(messagesRef.current)
              ).catch((err) => logger.warn("storage.save_failed", { key: "conversation" }, { err }));
              persistConversations([conv, ...conversations]);
            }
            setActiveConversationId(null);
            persistMessages([]);
          }}
          onDelete={(id) => {
            logger.info("conversation.deleted", { id });
            persistConversations(conversations.filter((c) => c.id !== id));
            AsyncStorage.removeItem(`jarvis_conv_${id}`).catch((err) =>
              logger.warn("storage.remove_failed", { key: "conversation" }, { err })
            );
            if (activeConversationId === id) {
              setActiveConversationId(null);
              persistMessages([]);
            }
          }}
        />
        <ActiveCallModal
          visible={showCall}
          isThinking={isLoading}
          isSpeaking={isSpeaking}
          handsFreeActive={handsFreeActive}
          language={settings.language}
          lastReply={[...messages].reverse().find((m) => m.role === "assistant")?.text}
          onClose={() => setShowCall(false)}
          onSendVoiceMessage={handleSendMessage}
          onStopSpeaking={handleStopSpeaking}
        />

        <ImageGenModal
          visible={showImageGen}
          defaultSize={settings.defaultImageSize}
          onClose={() => setShowImageGen(false)}
          onImageGenerated={(prompt, imageUrl) => {
            const nowTime = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
            const msg: Message = {
              id: `${Date.now()}-img`,
              role: "assistant",
              text: `Generated image for: "${prompt}"`,
              intent: "GENERATE_IMAGE",
              imageUrl,
              timestamp: nowTime,
            };
            persistMessages([...messagesRef.current, msg]);
          }}
        />
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  loader: {
    flex: 1,
    backgroundColor: THEME.bg,
    alignItems: "center",
    justifyContent: "center",
  },
  safe: {
    flex: 1,
    backgroundColor: THEME.bg,
  },
  main: {
    flex: 1,
  },
});
