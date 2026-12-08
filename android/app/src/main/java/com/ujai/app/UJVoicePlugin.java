package com.ujai.app;

import android.Manifest;
import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.speech.RecognizerIntent;

import com.getcapacitor.ActivityResult;
import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;

import java.util.ArrayList;

@CapacitorPlugin(
    name = "UJVoice",
    permissions = {
        @Permission(alias = "microphone", strings = { Manifest.permission.RECORD_AUDIO })
    }
)
public class UJVoicePlugin extends Plugin {
    @PluginMethod
    public void startListening(PluginCall call) {
        if (getPermissionState("microphone") != PermissionState.GRANTED) {
            requestPermissionForAlias("microphone", call, "microphonePermissionCallback");
            return;
        }
        launchRecognizer(call);
    }

    @PermissionCallback
    private void microphonePermissionCallback(PluginCall call) {
        if (call == null) return;
        if (getPermissionState("microphone") == PermissionState.GRANTED) {
            launchRecognizer(call);
        } else {
            call.reject("Microphone permission denied. Android Settings में UJ AI के लिए Microphone अनुमति दें।");
        }
    }

    private void launchRecognizer(PluginCall call) {
        Intent intent = new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH);
        intent.putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM);
        intent.putExtra(RecognizerIntent.EXTRA_LANGUAGE, call.getString("language", "hi-IN"));
        intent.putExtra(RecognizerIntent.EXTRA_LANGUAGE_PREFERENCE, call.getString("language", "hi-IN"));
        intent.putExtra(RecognizerIntent.EXTRA_PROMPT, call.getString("prompt", "UJ AI — बोलकर पूछें"));
        intent.putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS, false);
        try {
            startActivityForResult(call, intent, "recognitionResult");
        } catch (ActivityNotFoundException error) {
            call.reject("इस Android device पर system speech recognition service उपलब्ध नहीं है।");
        } catch (Exception error) {
            call.reject("Android voice input शुरू नहीं हो पाया।");
        }
    }

    @ActivityCallback
    private void recognitionResult(PluginCall call, ActivityResult result) {
        if (call == null) return;
        if (result.getResultCode() != Activity.RESULT_OK || result.getData() == null) {
            call.reject("Voice input cancel किया गया।");
            return;
        }
        ArrayList<String> matches = result.getData().getStringArrayListExtra(RecognizerIntent.EXTRA_RESULTS);
        String transcript = matches == null || matches.isEmpty() ? "" : matches.get(0).trim();
        if (transcript.isEmpty()) {
            call.reject("आवाज़ समझ नहीं आई। फिर से कोशिश करें।");
            return;
        }
        JSObject response = new JSObject();
        response.put("transcript", transcript);
        call.resolve(response);
    }
}
