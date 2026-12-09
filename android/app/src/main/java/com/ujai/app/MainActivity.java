package com.ujai.app;

import android.os.Bundle;
import android.webkit.CookieManager;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(UJTextToSpeechPlugin.class);
        super.onCreate(savedInstanceState);
        CookieManager cookieManager = CookieManager.getInstance();
        cookieManager.setAcceptCookie(true);
        if (getBridge() != null && getBridge().getWebView() != null) {
            // The app shell and its HTTPS API use different origins; keep the
            // HttpOnly, Secure, SameSite=None backend session cookie available.
            cookieManager.setAcceptThirdPartyCookies(getBridge().getWebView(), true);
        }
    }
}