package com.riya.ai;

import android.Manifest;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.os.Build;

import androidx.annotation.NonNull;
import androidx.core.content.ContextCompat;

import com.facebook.react.bridge.Arguments;
import com.facebook.react.bridge.Promise;
import com.facebook.react.bridge.ReactApplicationContext;
import com.facebook.react.bridge.ReactContextBaseJavaModule;
import com.facebook.react.bridge.ReactMethod;
import com.facebook.react.bridge.WritableMap;
import com.facebook.react.modules.core.DeviceEventManagerModule;

public class HandsFreeModule extends ReactContextBaseJavaModule {

    private static final String EVENT_WAKE_DETECTED = "wakeDetected";
    private static final String EVENT_SERVICE_STARTED = "serviceStarted";
    private static final String EVENT_SERVICE_STOPPED = "serviceStopped";
    private static final String EVENT_SERVICE_ERROR = "serviceError";

    private final ReactApplicationContext reactContext;
    private boolean isRunning = false;

    public HandsFreeModule(ReactApplicationContext reactContext) {
        super(reactContext);
        this.reactContext = reactContext;
    }

    @NonNull
    @Override
    public String getName() {
        return "HandsFree";
    }

    private void emitEvent(String eventName, WritableMap params) {
        if (reactContext.hasActiveReactInstance()) {
            reactContext
                .getJSModule(DeviceEventManagerModule.RCTDeviceEventEmitter.class)
                .emit(eventName, params);
        }
    }

    @ReactMethod
    public void addListener(String eventName) {
        // Required for NativeEventEmitter
    }

    @ReactMethod
    public void removeListeners(Integer count) {
        // Required for NativeEventEmitter
    }

    @ReactMethod
    public void start(Promise promise) {
        if (ContextCompat.checkSelfPermission(reactContext, Manifest.permission.RECORD_AUDIO)
                != PackageManager.PERMISSION_GRANTED) {
            promise.reject("PERMISSION_DENIED", "RECORD_AUDIO permission is required before starting hands-free mode.");
            return;
        }

        if (isRunning) {
            WritableMap ret = Arguments.createMap();
            ret.putBoolean("started", true);
            ret.putString("message", "Service already running");
            promise.resolve(ret);
            return;
        }

        Intent serviceIntent = new Intent(reactContext, HandsFreeService.class);
        serviceIntent.setAction(HandsFreeService.ACTION_START);

        HandsFreeService.setWakeCallback(command -> {
            WritableMap data = Arguments.createMap();
            data.putString("command", command != null ? command : "");
            data.putDouble("timestamp", System.currentTimeMillis());
            emitEvent(EVENT_WAKE_DETECTED, data);
        });

        HandsFreeService.setStateCallback((state, message) -> {
            WritableMap data = Arguments.createMap();
            data.putString("state", state != null ? state : "");
            data.putString("message", message != null ? message : "");
            if ("started".equals(state)) {
                isRunning = true;
                emitEvent(EVENT_SERVICE_STARTED, data);
            } else if ("stopped".equals(state)) {
                isRunning = false;
                emitEvent(EVENT_SERVICE_STOPPED, data);
            } else if ("error".equals(state)) {
                emitEvent(EVENT_SERVICE_ERROR, data);
            }
        });

        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                reactContext.startForegroundService(serviceIntent);
            } else {
                reactContext.startService(serviceIntent);
            }
            WritableMap ret = Arguments.createMap();
            ret.putBoolean("started", true);
            ret.putString("message", "Hands-free service starting");
            promise.resolve(ret);
        } catch (Exception e) {
            promise.reject("START_ERROR", "Failed to start hands-free service: " + e.getMessage(), e);
        }
    }

    @ReactMethod
    public void stop(Promise promise) {
        Intent serviceIntent = new Intent(reactContext, HandsFreeService.class);
        serviceIntent.setAction(HandsFreeService.ACTION_STOP);
        try {
            reactContext.startService(serviceIntent);
            isRunning = false;
            WritableMap ret = Arguments.createMap();
            ret.putBoolean("stopped", true);
            ret.putString("message", "Hands-free service stopping");
            promise.resolve(ret);
        } catch (Exception e) {
            promise.reject("STOP_ERROR", "Failed to stop hands-free service: " + e.getMessage(), e);
        }
    }

    @ReactMethod
    public void pause(Promise promise) {
        Intent serviceIntent = new Intent(reactContext, HandsFreeService.class);
        serviceIntent.setAction(HandsFreeService.ACTION_PAUSE);
        try {
            reactContext.startService(serviceIntent);
            WritableMap ret = Arguments.createMap();
            ret.putBoolean("paused", true);
            promise.resolve(ret);
        } catch (Exception e) {
            promise.reject("PAUSE_ERROR", e.getMessage(), e);
        }
    }

    @ReactMethod
    public void resume(Promise promise) {
        Intent serviceIntent = new Intent(reactContext, HandsFreeService.class);
        serviceIntent.setAction(HandsFreeService.ACTION_RESUME);
        try {
            reactContext.startService(serviceIntent);
            WritableMap ret = Arguments.createMap();
            ret.putBoolean("resumed", true);
            promise.resolve(ret);
        } catch (Exception e) {
            promise.reject("RESUME_ERROR", e.getMessage(), e);
        }
    }

    @ReactMethod
    public void isRunning(Promise promise) {
        WritableMap ret = Arguments.createMap();
        ret.putBoolean("running", isRunning);
        promise.resolve(ret);
    }
}
