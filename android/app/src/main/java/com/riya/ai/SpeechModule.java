package com.riya.ai;

import android.Manifest;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.speech.RecognitionListener;
import android.speech.RecognizerIntent;
import android.speech.SpeechRecognizer;

import androidx.annotation.NonNull;
import androidx.core.content.ContextCompat;

import com.facebook.react.bridge.Arguments;
import com.facebook.react.bridge.Promise;
import com.facebook.react.bridge.ReactApplicationContext;
import com.facebook.react.bridge.ReactContextBaseJavaModule;
import com.facebook.react.bridge.ReactMethod;
import com.facebook.react.bridge.WritableMap;
import com.facebook.react.modules.core.DeviceEventManagerModule;

import java.util.ArrayList;

public class SpeechModule extends ReactContextBaseJavaModule {

    private static final String EVENT_PARTIAL = "speechPartial";
    private static final String EVENT_RESULT = "speechResult";
    private static final String EVENT_ERROR = "speechError";
    private static final String EVENT_END = "speechEnd";

    private final ReactApplicationContext reactContext;
    private final Handler mainHandler = new Handler(Looper.getMainLooper());
    private SpeechRecognizer recognizer;

    public SpeechModule(ReactApplicationContext reactContext) {
        super(reactContext);
        this.reactContext = reactContext;
    }

    @NonNull
    @Override
    public String getName() {
        return "RiyaSpeech";
    }

    private void emitEvent(String name, WritableMap data) {
        if (reactContext.hasActiveReactInstance()) {
            reactContext
                .getJSModule(DeviceEventManagerModule.RCTDeviceEventEmitter.class)
                .emit(name, data);
        }
    }

    @ReactMethod
    public void addListener(String eventName) {}

    @ReactMethod
    public void removeListeners(Integer count) {}

    @ReactMethod
    public void start(String language, Promise promise) {
        if (ContextCompat.checkSelfPermission(reactContext, Manifest.permission.RECORD_AUDIO)
                != PackageManager.PERMISSION_GRANTED) {
            promise.reject("PERMISSION_DENIED", "RECORD_AUDIO permission is required.");
            return;
        }

        mainHandler.post(() -> {
            try {
                if (!SpeechRecognizer.isRecognitionAvailable(reactContext)) {
                    promise.reject("UNAVAILABLE", "Speech recognition is not available on this device.");
                    return;
                }

                if (recognizer != null) {
                    try {
                        recognizer.destroy();
                    } catch (Exception ignored) {}
                    recognizer = null;
                }

                recognizer = SpeechRecognizer.createSpeechRecognizer(reactContext);
                recognizer.setRecognitionListener(new RecognitionListener() {
                    @Override public void onReadyForSpeech(Bundle params) {}
                    @Override public void onBeginningOfSpeech() {}
                    @Override public void onRmsChanged(float rmsdB) {}
                    @Override public void onBufferReceived(byte[] buffer) {}

                    @Override
                    public void onEndOfSpeech() {
                        emitEvent(EVENT_END, Arguments.createMap());
                    }

                    @Override
                    public void onError(int error) {
                        WritableMap map = Arguments.createMap();
                        map.putInt("code", error);
                        map.putString("message", mapError(error));
                        emitEvent(EVENT_ERROR, map);
                    }

                    @Override
                    public void onResults(Bundle results) {
                        ArrayList<String> matches =
                            results.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION);
                        String text = (matches != null && !matches.isEmpty()) ? matches.get(0) : "";
                        WritableMap map = Arguments.createMap();
                        map.putString("text", text);
                        emitEvent(EVENT_RESULT, map);
                    }

                    @Override
                    public void onPartialResults(Bundle partialResults) {
                        ArrayList<String> matches =
                            partialResults.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION);
                        String text = (matches != null && !matches.isEmpty()) ? matches.get(0) : "";
                        if (!text.isEmpty()) {
                            WritableMap map = Arguments.createMap();
                            map.putString("text", text);
                            emitEvent(EVENT_PARTIAL, map);
                        }
                    }

                    @Override public void onEvent(int eventType, Bundle params) {}
                });

                Intent intent = new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH);
                intent.putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM);
                intent.putExtra(RecognizerIntent.EXTRA_LANGUAGE, (language != null && !language.isEmpty()) ? language : "en-US");
                intent.putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS, true);
                recognizer.startListening(intent);

                WritableMap ret = Arguments.createMap();
                ret.putBoolean("started", true);
                promise.resolve(ret);
            } catch (Exception e) {
                promise.reject("START_FAILED", e.getMessage(), e);
            }
        });
    }

    @ReactMethod
    public void stop(Promise promise) {
        mainHandler.post(() -> {
            try {
                if (recognizer != null) {
                    recognizer.stopListening();
                }
                WritableMap ret = Arguments.createMap();
                ret.putBoolean("stopped", true);
                promise.resolve(ret);
            } catch (Exception e) {
                promise.reject("STOP_FAILED", e.getMessage(), e);
            }
        });
    }

    private String mapError(int code) {
        switch (code) {
            case SpeechRecognizer.ERROR_AUDIO: return "Audio recording error";
            case SpeechRecognizer.ERROR_NETWORK:
            case SpeechRecognizer.ERROR_NETWORK_TIMEOUT: return "Network error during speech recognition";
            case SpeechRecognizer.ERROR_NO_MATCH: return "No speech recognized";
            case SpeechRecognizer.ERROR_SPEECH_TIMEOUT: return "No speech input";
            case SpeechRecognizer.ERROR_INSUFFICIENT_PERMISSIONS: return "Microphone permission denied";
            default: return "Speech recognition error (" + code + ")";
        }
    }
}
