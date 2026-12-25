package com.riya.ai;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import android.speech.RecognitionListener;
import android.speech.RecognizerIntent;
import android.speech.SpeechRecognizer;
import android.util.Log;

import androidx.core.app.NotificationCompat;

import java.util.ArrayList;

/**
 * Foreground service for background hands-free wake-word detection.
 *
 * Uses Android's native SpeechRecognizer exclusively for keyword spotting
 * ("Hey Rayi" / "Hey Riya"). Avoids simultaneous AudioRecord microphone contention.
 *
 * Privacy: Audio is processed entirely on-device. No audio is uploaded
 * to any cloud service, stored to disk, or written to IndexedDB.
 */
public class HandsFreeService extends Service {

    private static final String TAG = "HandsFreeService";
    private static final String CHANNEL_ID = "rayi_handsfree";
    private static final int NOTIFICATION_ID = 9001;

    public static final String ACTION_START = "com.riya.ai.ACTION_START_HANDSFREE";
    public static final String ACTION_STOP = "com.riya.ai.ACTION_STOP_HANDSFREE";
    public static final String ACTION_PAUSE = "com.riya.ai.ACTION_PAUSE_HANDSFREE";
    public static final String ACTION_RESUME = "com.riya.ai.ACTION_RESUME_HANDSFREE";

    // Callbacks to plugin
    private static WakeCallback wakeCallback;
    private static StateCallback stateCallback;

    private Handler handler;
    private volatile boolean isRecording = false;

    // Wake word detection via Android SpeechRecognizer
    private SpeechRecognizer speechRecognizer;
    private boolean recognizerListening = false;

    public interface WakeCallback {
        void onWakeDetected(String command);
    }

    public interface StateCallback {
        void onStateChanged(String state, String message);
    }

    public static void setWakeCallback(WakeCallback callback) {
        wakeCallback = callback;
    }

    public static void setStateCallback(StateCallback callback) {
        stateCallback = callback;
    }

    @Override
    public void onCreate() {
        super.onCreate();
        handler = new Handler(Looper.getMainLooper());
        createNotificationChannel();
    }

    @Override
    public int onStartCommand(Intent intent, int flags, int startId) {
        if (intent == null) {
            stopSelf();
            return START_NOT_STICKY;
        }

        String action = intent.getAction();
        if (ACTION_STOP.equals(action)) {
            stopService();
            return START_NOT_STICKY;
        }
        if (ACTION_PAUSE.equals(action)) {
            pauseListening();
            return START_STICKY;
        }
        if (ACTION_RESUME.equals(action)) {
            resumeListening();
            return START_STICKY;
        }
        if (ACTION_START.equals(action)) {
            startService();
        }

        return START_STICKY;
    }

    private void startService() {
        if (isRecording) {
            if (BuildConfig.DEBUG) Log.d(TAG, "Service already running");
            return;
        }

        isRecording = true;

        // Start foreground with notification
        Notification notification = buildNotification("Rayi is listening for 'Hey Rayi'");
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            startForeground(NOTIFICATION_ID, notification, ServiceInfo.FOREGROUND_SERVICE_TYPE_MICROPHONE);
        } else {
            startForeground(NOTIFICATION_ID, notification);
        }

        // Initialize SpeechRecognizer as the sole microphone consumer
        initSpeechRecognizer();

        notifyState("started", "Hands-free service started");
        if (BuildConfig.DEBUG) Log.d(TAG, "Hands-free service started");
    }

    private void stopService() {
        isRecording = false;
        stopSpeechRecognizer();
        stopForeground(true);
        stopSelf();
        notifyState("stopped", "Hands-free service stopped");
        if (BuildConfig.DEBUG) Log.d(TAG, "Hands-free service stopped");
    }

    // ─── Wake-Word Detection via SpeechRecognizer ─────────────────

    private void initSpeechRecognizer() {
        handler.post(() -> {
            try {
                stopSpeechRecognizer();

                if (!SpeechRecognizer.isRecognitionAvailable(getApplicationContext())) {
                    Log.w(TAG, "SpeechRecognizer not available on this device");
                    notifyState("error", "SpeechRecognizer not available");
                    return;
                }

                speechRecognizer = SpeechRecognizer.createSpeechRecognizer(getApplicationContext());
                if (speechRecognizer == null) {
                    Log.w(TAG, "Failed to create SpeechRecognizer");
                    notifyState("error", "Failed to create SpeechRecognizer");
                    return;
                }

                speechRecognizer.setRecognitionListener(new RecognitionListener() {
                    @Override
                    public void onReadyForSpeech(Bundle params) {
                        recognizerListening = true;
                        if (BuildConfig.DEBUG) Log.d(TAG, "SpeechRecognizer: onReadyForSpeech");
                    }

                    @Override
                    public void onBeginningOfSpeech() {
                        if (BuildConfig.DEBUG) Log.d(TAG, "SpeechRecognizer: onBeginningOfSpeech");
                    }

                    @Override
                    public void onRmsChanged(float rmsdB) {
                        // Optional RMS tracking
                    }

                    @Override
                    public void onBufferReceived(byte[] buffer) {
                        // Optional buffer callback
                    }

                    @Override
                    public void onEndOfSpeech() {
                        recognizerListening = false;
                        if (BuildConfig.DEBUG) Log.d(TAG, "SpeechRecognizer: onEndOfSpeech");
                    }

                    @Override
                    public void onError(int error) {
                        recognizerListening = false;
                        Log.w(TAG, "SpeechRecognizer onError: " + error);

                        // Ensure microphone is freed on error
                        if (speechRecognizer != null) {
                            try {
                                speechRecognizer.cancel();
                            } catch (Exception ignored) {}
                        }

                        if (!isRecording) return;

                        if (error == SpeechRecognizer.ERROR_INSUFFICIENT_PERMISSIONS) {
                            notifyState("error", "Microphone permission denied");
                            return;
                        }

                        // For CLIENT, RECOGNIZER_BUSY, or AUDIO errors, destroy the corrupted instance
                        // so scheduleRestart() re-initializes a fresh SpeechRecognizer instance.
                        if (error == SpeechRecognizer.ERROR_CLIENT ||
                            error == SpeechRecognizer.ERROR_RECOGNIZER_BUSY ||
                            error == SpeechRecognizer.ERROR_AUDIO) {
                            try {
                                if (speechRecognizer != null) {
                                    speechRecognizer.destroy();
                                    speechRecognizer = null;
                                }
                            } catch (Exception ignored) {}
                        }

                        // Schedule restart for transient speech/network timeouts
                        long delay = (error == SpeechRecognizer.ERROR_NO_MATCH ||
                                      error == SpeechRecognizer.ERROR_SPEECH_TIMEOUT) ? 200 : 500;
                        scheduleRestart(delay);
                    }

                    @Override
                    public void onResults(Bundle results) {
                        recognizerListening = false;
                        if (results != null) {
                            ArrayList<String> matches = results.getStringArrayList(
                                SpeechRecognizer.RESULTS_RECOGNITION
                            );
                            if (matches != null && !matches.isEmpty()) {
                                String transcript = matches.get(0).toLowerCase().trim();
                                processTranscript(transcript);
                            }
                        }

                        // If still recording and not in wake pause, continue listening
                        if (isRecording && !recognizerListening) {
                            scheduleRestart(250);
                        }
                    }

                    @Override
                    public void onPartialResults(Bundle partialResults) {
                        if (partialResults != null) {
                            ArrayList<String> matches = partialResults.getStringArrayList(
                                SpeechRecognizer.RESULTS_RECOGNITION
                            );
                            if (matches != null && !matches.isEmpty()) {
                                String transcript = matches.get(0).toLowerCase().trim();
                                processTranscript(transcript);
                            }
                        }
                    }

                    @Override
                    public void onEvent(int eventType, Bundle params) {
                        // Event callback
                    }
                });

                // Start listening for speech
                startRecognizerListening();

            } catch (Exception e) {
                Log.e(TAG, "Failed to initialize SpeechRecognizer", e);
            }
        });
    }

    private void scheduleRestart(long delayMs) {
        if (!isRecording) return;
        handler.removeCallbacksAndMessages(null);
        handler.postDelayed(() -> {
            if (!isRecording) return;
            if (speechRecognizer == null) {
                initSpeechRecognizer();
            } else {
                startRecognizerListening();
            }
        }, delayMs);
    }

    private void startRecognizerListening() {
        if (speechRecognizer == null || !isRecording || recognizerListening) return;

        try {
            Intent intent = new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH);
            intent.putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL,
                RecognizerIntent.LANGUAGE_MODEL_FREE_FORM);
            intent.putExtra(RecognizerIntent.EXTRA_LANGUAGE, "en-US");
            intent.putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS, true);
            intent.putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, 1);
            speechRecognizer.startListening(intent);
        } catch (Exception e) {
            Log.e(TAG, "Failed to start listening", e);
            recognizerListening = false;
        }
    }

    /**
     * Normalizes input speech transcripts for deterministic wake-word evaluation.
     */
    private String normalizeTranscript(String text) {
        if (text == null) return "";
        String s = text.toLowerCase()
            .replaceAll("[“”\"']", "")
            .replaceAll("[…—–]", " ")
            .replaceAll("[.,!?;:]+", " ")
            .replaceAll("\\s+", " ")
            .trim();
        // Normalize known STT token splits
        s = s.replaceAll("\\bheyr\\s+iya\\b", "hey riya")
             .replaceAll("\\bheyriya\\b", "hey riya")
             .replaceAll("\\bheyrayi\\b", "hey rayi");
        return s;
    }

    /**
     * Detects whether "Riya" (or supported aliases) is used as an ordinary conversation object or topic,
     * rather than an intentional wake invocation.
     */
    private boolean isOrdinaryMention(String normalized) {
        if (normalized == null || normalized.isEmpty()) return false;

        // 1. Prepositional or conversational object mentions
        java.util.regex.Pattern prepPattern = java.util.regex.Pattern.compile(
            "\\b(about|to|with|for|of|from|at|by|like|than|meet|meeting|met|call|calling|called|text|texting|texted|know|knows|knew|saw|tell\\s+me\\s+about|talking\\s+about|talked\\s+about|talking\\s+to|talked\\s+to|heard\\s+of|heard\\s+about|named)\\s+(rayi|riya|rhea|reeya|riah|reah)\\b",
            java.util.regex.Pattern.CASE_INSENSITIVE
        );
        if (prepPattern.matcher(normalized).find()) {
            return true;
        }

        // 2. Third-person descriptive statements
        java.util.regex.Pattern thirdPersonPattern = java.util.regex.Pattern.compile(
            "^(?:(?:the\\s+)?(?:person|girl|friend|name)\\s+)?(rayi|riya|rhea|reeya|riah|reah)\\s+(is|was|has|had|said|says|told|tells|mentioned|thinks|thought|likes|liked|loves|loved|hates|hated|wants|wanted|works|worked|lives|lived|went|goes|came|comes|doesnt|doesn't|didnt|didn't|isnt|isn't|wasnt|wasn't)\\b",
            java.util.regex.Pattern.CASE_INSENSITIVE
        );
        if (thirdPersonPattern.matcher(normalized).find()) {
            return true;
        }

        return false;
    }

    /**
     * Process speech transcript for wake-word detection.
     */
    private void processTranscript(String transcript) {
        if (transcript == null || transcript.isEmpty() || !isRecording) return;

        String normalized = normalizeTranscript(transcript);
        if (normalized.isEmpty()) return;

        // False-trigger protection: reject ordinary conversation mentions
        if (isOrdinaryMention(normalized)) {
            if (BuildConfig.DEBUG) {
                Log.d(TAG, "Ignored ordinary mention of Riya (length=" + transcript.length() + ")");
            }
            return;
        }

        // Prefix wake phrases: must appear at start of transcript
        String[] prefixPhrases = {
            "hey rayi", "hey riya", "hey reeya", "hey rhea",
            "hi rayi", "hi riya", "hi reeya", "hi rhea",
            "hello rayi", "hello riya",
            "ok rayi", "ok riya", "okay rayi", "okay riya",
            "suno rayi", "suno riya", "yo rayi", "yo riya"
        };

        for (String phrase : prefixPhrases) {
            if (normalized.startsWith(phrase)) {
                String after = normalized.substring(phrase.length())
                    .replaceAll("^[,\\s]+", "").trim();
                wakeTriggered(after);
                return;
            }
        }

        // Standalone token: "rayi", "riya", "reeya", "rhea" spoken alone
        if (normalized.equals("riya") || normalized.equals("rayi") ||
            normalized.equals("reeya") || normalized.equals("rhea")) {
            wakeTriggered("");
            return;
        }

        // Direct address with command (e.g. "riya what time is it")
        java.util.regex.Pattern directAddress = java.util.regex.Pattern.compile(
            "^(rayi|riya|reeya|rhea)\\s+(.+)$",
            java.util.regex.Pattern.CASE_INSENSITIVE
        );
        java.util.regex.Matcher m = directAddress.matcher(normalized);
        if (m.matches()) {
            String command = m.group(2).trim();
            wakeTriggered(command);
            return;
        }
    }

    private void wakeTriggered(String command) {
        if (BuildConfig.DEBUG) {
            Log.d(TAG, "Wake word detected (commandLength=" + (command != null ? command.length() : 0) + ")");
        }

        // Immediately release mic from native recognizer so web/command capture has exclusive access
        recognizerListening = false;
        if (speechRecognizer != null) {
            try {
                speechRecognizer.cancel();
            } catch (Exception ignored) {}
        }

        if (wakeCallback != null) {
            String finalCommand = command.isEmpty() ? "Hey Rayi" : command;
            handler.post(() -> wakeCallback.onWakeDetected(finalCommand));
        }

        updateNotification("Wake word detected! Processing command...");
    }

    private void stopSpeechRecognizer() {
        recognizerListening = false;
        if (handler != null) {
            handler.removeCallbacksAndMessages(null);
        }
        if (speechRecognizer != null) {
            try {
                speechRecognizer.cancel();
                speechRecognizer.stopListening();
                speechRecognizer.destroy();
            } catch (Exception ignored) {}
            speechRecognizer = null;
        }
    }

    // ─── Notification ─────────────────────────────────────────────

    private void createNotificationChannel() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            NotificationChannel channel = new NotificationChannel(
                CHANNEL_ID,
                "Rayi Hands-Free",
                NotificationManager.IMPORTANCE_LOW
            );
            channel.setDescription("Microphone is active for hands-free wake-word detection");
            channel.setShowBadge(false);

            NotificationManager manager = getSystemService(NotificationManager.class);
            if (manager != null) {
                manager.createNotificationChannel(channel);
            }
        }
    }

    private Notification buildNotification(String text) {
        // Tap notification to return to app
        Intent launchIntent = getPackageManager().getLaunchIntentForPackage(getPackageName());
        PendingIntent pendingIntent = PendingIntent.getActivity(
            this, 0, launchIntent,
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );

        // Stop action
        Intent stopIntent = new Intent(this, HandsFreeService.class);
        stopIntent.setAction(ACTION_STOP);
        PendingIntent stopPending = PendingIntent.getService(
            this, 1, stopIntent,
            PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE
        );

        return new NotificationCompat.Builder(this, CHANNEL_ID)
            .setContentTitle("Rayi AI")
            .setContentText(text)
            .setSmallIcon(android.R.drawable.ic_btn_speak_now)
            .setContentIntent(pendingIntent)
            .addAction(android.R.drawable.ic_media_pause, "Stop", stopPending)
            .setOngoing(true)
            .setPriority(NotificationCompat.PRIORITY_LOW)
            .setCategory(NotificationCompat.CATEGORY_SERVICE)
            .build();
    }

    private void updateNotification(String text) {
        NotificationManager manager = getSystemService(NotificationManager.class);
        if (manager != null) {
            manager.notify(NOTIFICATION_ID, buildNotification(text));
        }
    }

    // ─── Pause / Resume ────────────────────────────────────────────

    /**
     * Pause microphone listening. Called when wake word is detected
     * and command capture begins. Prevents dual-microphone contention.
     */
    private void pauseListening() {
        if (BuildConfig.DEBUG) Log.d(TAG, "Pausing listening (wake detected, command capture starting)");
        isRecording = false;
        stopSpeechRecognizer();
        updateNotification("Command captured — processing...");
    }

    /**
     * Resume microphone listening. Called after command is processed
     * and TTS finishes. Restarts wake-word detection.
     */
    private void resumeListening() {
        if (BuildConfig.DEBUG) Log.d(TAG, "Resuming listening (back to wake-word detection)");
        if (!isRecording) {
            isRecording = true;
            initSpeechRecognizer();
        }
        updateNotification("Rayi is listening for 'Hey Rayi'");
    }

    // ─── Helpers ──────────────────────────────────────────────────

    private void notifyState(String state, String message) {
        if (stateCallback != null) {
            handler.post(() -> stateCallback.onStateChanged(state, message));
        }
    }

    @Override
    public IBinder onBind(Intent intent) {
        return null;
    }

    @Override
    public void onDestroy() {
        isRecording = false;
        stopSpeechRecognizer();
        super.onDestroy();
    }
}
