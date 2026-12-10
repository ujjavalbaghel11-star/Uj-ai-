package com.ujai.app;

import android.speech.tts.TextToSpeech;
import android.speech.tts.Voice;
import android.speech.tts.UtteranceProgressListener;
import android.os.Bundle;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name = "UJTextToSpeech")
public class UJTextToSpeechPlugin extends Plugin {
    private TextToSpeech engine;
    private volatile boolean ready = false;
    private final Map<String, PluginCall> pending = new ConcurrentHashMap<>();

    @Override
    public void load() {
        engine = new TextToSpeech(getContext(), status -> {
            ready = status == TextToSpeech.SUCCESS;
            if (ready) {
                engine.setOnUtteranceProgressListener(new UtteranceProgressListener() {
                    @Override public void onStart(String id) {}
                    @Override public void onDone(String id) {
                        PluginCall call = pending.remove(id);
                        if (call != null) getBridge().executeOnMainThread(call::resolve);
                    }
                    @Override public void onError(String id) {
                        PluginCall call = pending.remove(id);
                        if (call != null) getBridge().executeOnMainThread(() -> call.reject("Android voice output failed."));
                    }
                });
            }
        });
    }

    @PluginMethod
    public void speak(PluginCall call) {
        String text = call.getString("text", "");
        String language = call.getString("lang", "hi-IN");
        if (text.trim().isEmpty()) { call.reject("Speech text is empty."); return; }
        if (!ready || engine == null) { call.reject("Android Text-to-Speech engine is not ready. Check that a speech engine is installed."); return; }

        Locale locale = Locale.forLanguageTag(language);
        int languageResult = engine.setLanguage(locale);
        if (languageResult == TextToSpeech.LANG_MISSING_DATA || languageResult == TextToSpeech.LANG_NOT_SUPPORTED) {
            languageResult = engine.setLanguage(Locale.getDefault());
        }
        if (languageResult == TextToSpeech.LANG_MISSING_DATA || languageResult == TextToSpeech.LANG_NOT_SUPPORTED) {
            call.reject("इस भाषा की आवाज़ Android में install नहीं है। Text-to-Speech voice data install करें।");
            return;
        }

        // Prefer an installed voice matching the requested assistant profile.
        String profile = call.getString("profile", "female");
        Set<Voice> availableVoices = engine.getVoices();
        if (availableVoices != null) {
            String preferred = "male".equalsIgnoreCase(profile)
                ? "male|david|daniel|george|james|mark|guy|rishi|aarav"
                : "female|woman|samantha|ava|susan|zira|lekha|kalpana|aditi|priya|neerja|veena|karen";
            Voice selected = null;
            for (Voice voice : availableVoices) {
                Locale voiceLocale = voice.getLocale();
                if (voiceLocale == null || !voiceLocale.getLanguage().equalsIgnoreCase(locale.getLanguage())) continue;
                String voiceName = voice.getName().toLowerCase(Locale.ROOT);
                for (String hint : preferred.split("\\|")) {
                    if (voiceName.contains(hint)) { selected = voice; break; }
                }
                if (selected != null) break;
            }
            if (selected != null) engine.setVoice(selected);
        }
        engine.setSpeechRate(call.getDouble("rate", 1.0).floatValue());
        engine.setPitch(call.getDouble("pitch", 1.0).floatValue());
        String id = call.getCallbackId();
        pending.put(id, call);
        Bundle params = new Bundle();
        params.putFloat(TextToSpeech.Engine.KEY_PARAM_VOLUME, 1.0f);
        int result = engine.speak(text, TextToSpeech.QUEUE_FLUSH, params, id);
        if (result == TextToSpeech.ERROR) {
            pending.remove(id);
            call.reject("Android Text-to-Speech could not start.");
        }
    }

    @PluginMethod
    public void stop(PluginCall call) {
        if (engine != null) engine.stop();
        for (PluginCall pendingCall : pending.values()) pendingCall.resolve();
        pending.clear();
        call.resolve(new JSObject());
    }

    @Override
    protected void handleOnDestroy() {
        if (engine != null) { engine.stop(); engine.shutdown(); engine = null; }
        pending.clear();
    }
}
