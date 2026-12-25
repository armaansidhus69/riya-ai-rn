# Riya AI v2.0 ("Big Update") Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Deliver Riya AI v2.0 on Android (`com.riya.ai`) with foreground Speech-to-Text (STT), Live Voice Call mode (`ActiveCallModal`), Neural TTS (`/api/tts` via `expo-audio`), Cloud Sync (Tasks/Memories/Conversations), `ImageGenModal`, `WebDocsView`, extended device controls, and PIN/Biometric security.

**Architecture:** Incremental modular expansion on top of the existing `riya-ai-rn` (v1.0.7) Liquid Glass React Native + Expo SDK 58 app. Each new capability lives in a focused utility/hook/component (`src/utils/`, `src/hooks/`, `src/components/`), uses `src/utils/logger.ts` for structured observability with `X-Request-Id` correlation, and degrades gracefully offline or in Guest mode.

**Tech Stack:** React Native 0.88.2, Expo SDK 58 (`expo-speech`, `expo-audio`, `expo-document-picker`, `expo-local-authentication`, `expo-battery`, `expo-blur`), TypeScript 6, Supabase Auth, Express Backend (`https://jarvis-lite-i7wn.onrender.com`), Android Java Native Module (`HandsFreeModule` / `HandsFreeService`).

**Spec:** [PRD_Riya_AI_v2.md](file:///C:/Users/armaa/.gemini/antigravity/brain/ddfa8830-3075-473d-9988-73da0512eedf/PRD_Riya_AI_v2.md)

## Global Constraints

- **Expo SDK 58 Compatibility:** Never install `expo-av` or SDK <58 packages; use `expo-audio` / `expo-speech` / `expo-local-authentication` / `expo-battery` via `npx expo install`.
- **Liquid Glass UI System (`src/theme.ts`):** Base `#0B0D12`, frosted cards `rgba(255,255,255,0.05)` with `1px` `rgba(255,255,255,0.08)` border, `borderRadius: 18`, `borderCurve: "continuous"`, white capsule CTAs (`#FFFFFF` bg / `#111111` text), `Inter` fonts, 160ms reduced-motion animations.
- **Observability & Privacy:** Every network call must use `authedFetch` / `maybeAuthedFetch` with `createRequestId()` and `logger`; never log raw speech transcripts, tokens, PINs, or passwords.
- **Android 14+ & R8 Compliance:** Maintain `RECORD_AUDIO` runtime permission checks and zero `-dontwarn` R8 hacks in `proguard-rules.pro`.
- **Accessibility:** Minimum `44x44` touch targets, `accessibilityRole="button"`, `accessibilityLabel`, and `keyboardShouldPersistTaps="handled"`.

## Review Focus

- **Dual-mic contention:** Starting foreground STT or `ActiveCallModal` while `HandsFreeService` is active must pause `HandsFreeService` first and resume it only after call/STT ends.
- **Render 30-60s cold start:** `/api/chat`, `/api/tts`, and cloud sync calls must surface a non-blocking *"Waking up Riya server..."* indicator after 5s and never freeze UI.
- **Guest / Unauthenticated mode:** Cloud Sync and Neural TTS must skip or fall back cleanly (`expo-speech` + `AsyncStorage`) when `authUser` is null without throwing uncaught errors.
- **Corrupted or partial backend payloads:** Missing `imageUrl`, empty `/api/tts` audio, or malformed sync rows must fall back gracefully and log `WARN`/`ERROR` via `logger`.
- **Empty / permission-denied states:** Denying `RECORD_AUDIO` or Biometrics must show clear inline recovery guidance rather than silent failure or crash.

---

### Task 1: Foreground Speech-to-Text (`useSpeechRecognition` + Android `SpeechModule`)

**Files:**
- Create: `android/app/src/main/java/com/riya/ai/SpeechModule.java`
- Modify: `android/app/src/main/java/com/riya/ai/HandsFreePackage.java`
- Create: `src/hooks/useSpeechRecognition.ts`
- Modify: `src/components/ChatView.tsx`
- Test: `scripts/test-speech-state.ts`

**Interfaces:**
- Produces: `useSpeechRecognition(lang?: string)` returning `{ isListening, transcript, interimTranscript, error, startListening, stopListening }`

- [ ] **Step 1: Write unit test for transcript normalization & state transitions**
- [ ] **Step 2: Run `npx tsx scripts/test-speech-state.ts` to verify failure before implementation**
- [ ] **Step 3: Implement `SpeechModule.java` (Android `SpeechRecognizer` with partial results) and register in `HandsFreePackage.java`**
- [ ] **Step 4: Implement `src/hooks/useSpeechRecognition.ts` (pausing `HandsFree` during dictation) and add a Dictate button in `ChatView.tsx`**
- [ ] **Step 5: Run `npx tsc --noEmit` and `npx tsx scripts/test-speech-state.ts`, then commit**

---

### Task 2: Neural TTS (`/api/tts`) with `expo-audio` & `expo-speech` Fallback

**Files:**
- Modify: `package.json` (install `expo-audio`)
- Modify: `src/utils/audio.ts`
- Test: `scripts/test-tts-fallback.ts`

**Interfaces:**
- Preserves: `SpeechController.speak(text, options)` and `SpeechController.stop()`

- [ ] **Step 1: Install `expo-audio` via `npx expo install expo-audio`**
- [ ] **Step 2: Write test verifying `SpeechController.cleanText` and fallback path when `/api/tts` fails or times out**
- [ ] **Step 3: Update `SpeechController.speak` in `src/utils/audio.ts` to try `/api/tts` via `createRequestId()` + `expo-audio`, falling back to `expo-speech` on error/offline**
- [ ] **Step 4: Run `npx tsc --noEmit` and `npx tsx scripts/test-tts-fallback.ts`, then commit**

---

### Task 3: Live Voice Call Mode (`ActiveCallModal`)

**Files:**
- Create: `src/components/ActiveCallModal.tsx`
- Modify: `App.tsx`
- Modify: `src/components/HeaderHUD.tsx`

**Interfaces:**
- Consumes: `useSpeechRecognition`, `SpeechController`, `handleSendMessage`, `ArcReactorButton`, `useEntranceAnimation`

- [ ] **Step 1: Create `src/components/ActiveCallModal.tsx` using Liquid Glass `AI_UI.sheetBg`, `ArcReactorButton`, live transcript preview, mute toggle, and end-call capsule**
- [ ] **Step 2: Wire listen -> think -> speak continuous loop and `HeaderHUD` phone-call trigger in `App.tsx`**
- [ ] **Step 3: Run `npx tsc --noEmit` and verify modal entrance/exit + `HandsFree` pause/resume, then commit**

---

### Task 4: Cloud Sync (Tasks, Memories, Conversations)

**Files:**
- Create: `src/utils/cloudSync.ts`
- Modify: `App.tsx`
- Test: `scripts/test-cloud-sync.ts`

**Interfaces:**
- Produces: `syncFromCloud(requestId)`, `pushTaskToCloud(task)`, `deleteTaskFromCloud(id)`, `pushMemoryToCloud(fact)`, `deleteMemoryFromCloud(id)`

- [ ] **Step 1: Write unit test for timestamp-based merge (`mergeByUpdatedAt`) between local `AsyncStorage` and remote rows**
- [ ] **Step 2: Run `npx tsx scripts/test-cloud-sync.ts` to verify failure**
- [ ] **Step 3: Implement `src/utils/cloudSync.ts` using `authedFetch` + `logger` (skipping cleanly in Guest mode)**
- [ ] **Step 4: Wire `syncFromCloud` on `authUser` sign-in and background mutations in `App.tsx`**
- [ ] **Step 5: Run `npx tsc --noEmit` and `npx tsx scripts/test-cloud-sync.ts`, then commit**

---

### Task 5: AI Image Generation (`ImageGenModal`) & Inline Chat Rendering

**Files:**
- Create: `src/components/ImageGenModal.tsx`
- Modify: `src/components/ChatView.tsx` (`MessageBubble` renders `item.imageUrl` when present)
- Modify: `App.tsx` (handle `GENERATE_IMAGE` intent)

- [ ] **Step 1: Create `ImageGenModal.tsx` with prompt input, `1K`/`2K`/`4K` white capsule selector, and `/api/generate-image` call**
- [ ] **Step 2: Render `item.imageUrl` inside `MessageBubble` in `ChatView.tsx` and handle `GENERATE_IMAGE` intent in `App.tsx`**
- [ ] **Step 3: Run `npx tsc --noEmit` and commit**

---

### Task 6: Document Summarizer (`WebDocsView`) & Extended Device Controls

**Files:**
- Create: `src/components/WebDocsView.tsx`
- Modify: `src/components/BottomNavBar.tsx` (or `DeviceActionsView` quick link)
- Modify: `src/utils/deviceControls.ts` (add battery check via `expo-battery` and Android alarm intent via `Linking` / native intent)
- Modify: `src/components/DeviceActionsView.tsx`

- [ ] **Step 1: Install `expo-battery` via `npx expo install expo-battery`**
- [ ] **Step 2: Build `WebDocsView.tsx` using `expo-document-picker` to pick PDF/text files and summarize via backend**
- [ ] **Step 3: Add `checkBattery()` and `setAlarm(time, label)` to `deviceControls.ts` and wire buttons in `DeviceActionsView.tsx`**
- [ ] **Step 4: Run `npx tsc --noEmit` and commit**

---

### Task 7: Custom PIN Change, Biometric Unlock, & Cold-Start Banner

**Files:**
- Modify: `package.json` (install `expo-local-authentication`)
- Modify: `src/components/SettingsModal.tsx` (4-digit PIN change input + Biometric Lock toggle)
- Modify: `src/components/PinLockScreen.tsx` (Biometric prompt button)
- Modify: `App.tsx` (show *"Waking up Riya server..."* banner if `isLoading` > 5s)

- [ ] **Step 1: Install `expo-local-authentication` via `npx expo install expo-local-authentication`**
- [ ] **Step 2: Add PIN change validation (4 digits) in `SettingsModal.tsx` and biometric unlock in `PinLockScreen.tsx`**
- [ ] **Step 3: Add 5s cold-start indicator in `App.tsx` / `ChatView.tsx`**
- [ ] **Step 4: Run `npx tsc --noEmit`, `.\gradlew.bat assembleRelease`, install on phone (`adb install -r`), verify `logcat`, and tag `v2.0.0` release**
