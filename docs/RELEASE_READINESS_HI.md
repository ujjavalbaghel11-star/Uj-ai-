# UJ AI v3.2.19 — cross-platform readiness (23 Dec 2026)

## इस branch में क्या बदला

- Web PWA अपने origin पर API से जुड़ती है। Native packages का public HTTPS API origin build time पर configure होता है; client में provider secret नहीं है।
- App PIN backend पर प्रति session लागू होता है। नई session PIN verify करती है; PIN set/change होने पर दूसरी sessions दोबारा lock होती हैं।
- Client startup के DOM errors ठीक हुए; chat sidebar और current conversation foreground refresh से sync होते हैं।
- PWA config/avatars precache होते हैं; API requests service worker में cache नहीं होते।
- Android version 3.2.19; iOS Xcode source project, microphone/speech permission descriptions और simulator CI workflow.
- Passkeys केवल supported secure same-origin browser में दिखते हैं; native cross-origin WebView passkeys अलग domain association और real-device test माँगते हैं।

## Local testing

```bash
npm ci
npm run check
npm test
npm start
```

Browser: `http://localhost:3000`. Automated tests use temporary SQLite data, test accounts and a mock AI provider; they do not verify a live provider.

## Native packaging

```bash
UJ_API_BASE_URL=https://YOUR-BACKEND.example npm run native:configure
npm run cap:sync
npm run cap:sync:ios
```

Native builds में generated config केवल public origin रखता है। Web source में `public/app-config.js` वापस same-origin रखना आवश्यक है। GitHub workflows repository variable `UJ_API_BASE_URL` उपयोग करते हैं, default existing service `https://uj-ai-1.onrender.com` है; उसका live behavior verified नहीं है।

- Android: SDK 36 + Java 21 के साथ `npm run android:build`; GitHub Actions debug APK workflow भी उपलब्ध है।
- iOS: Mac + Xcode + CocoaPods; manual Build iOS Simulator App workflow simulator artifact बनाता है, signed IPA नहीं। Device installation के लिए Apple signing/provisioning और domain association required हैं।

## Production readiness बाकी

- Persistent storage और database backup/restart recovery verify करें। Free hosting या ephemeral disk पर SQLite history durable नहीं मानी जा सकती; billing/hosting changes के लिए approval चाहिए।
- Live AI provider credentials केवल secure backend environment में configure/test करें। Default Gemini/Meta order में OpenAI को explicitly enable करना है।
- Android Chrome/WebView, iPhone Safari/WKWebView, desktop HTTPS: login, PIN, passkey, sync, Hindi voice और PWA installability actual devices पर test करें। iOS cross-origin cookie/session flow अभी device-tested नहीं है।
- Google OAuth और password reset disabled हैं। इन्हें live integration न बताएं।
- Generated iOS icon/splash final branding से बदलना बाकी है।
- यह branch production merge, live deploy या signed release नहीं है।
