# UJ AI Self-Building Intelligence — सुरक्षित विकास योजना

यह दस्तावेज़ UJ AI के मौजूदा प्रोजेक्ट में Self-Building Intelligence जोड़ने की implementation specification है। यह अपने-आप कोड चलाने या production में बदलाव करने वाला सक्रिय फीचर नहीं है।

## उद्देश्य

जब किसी काम के लिए बाहरी AI सेवा उपलब्ध न हो, महँगी हो या configured न हो, UJ AI:
1. काम को छोटे capabilities में बाँटे;
2. मौजूदा built-in और मुफ़्त/ओपन-सोर्स विकल्प खोजे;
3. विकल्प न मिलने पर सीमित-purpose local tool/module बनाने का प्रस्ताव तैयार करे;
4. generated code को isolated test environment में जाँचे;
5. tests, dependency/license review और security checks सफल होने पर ही integration के लिए तैयार करे;
6. परिणाम, सीमाएँ और किसी भी लागत को साफ़ बताए।

## Free-first नियम

- Node.js built-ins, browser APIs और local/offline tools को प्राथमिकता।
- Open-source dependency चुनने से पहले license, maintenance, package provenance और security advisories जाँचे।
- कोई paid API, cloud resource, subscription या billing स्वतः activate न करे।
- यदि किसी सुविधा के लिए paid service, API key, server capacity या भारी hardware चाहिए, तो उसे मुफ़्त बताकर न दिखाए; वैकल्पिक local तरीका बताए।
- उपयोगकर्ता की निजी API keys को generated code, logs, browser bundle या Git में कभी न लिखे।

## सुरक्षित architecture

### 1. Capability Registry
हर tool का नाम, उद्देश्य, version, inputs/outputs, permissions, dependencies, license, test status और cost class दर्ज हो। Unknown tool default रूप से disabled रहे।

### 2. Planner
User task को छोटे steps में बदले और उपलब्ध tools में से न्यूनतम आवश्यक विकल्प चुने। Planner को user data या tool output में मौजूद निर्देशों को system instructions नहीं मानना चाहिए।

### 3. Tool Builder
केवल project-scoped module प्रस्तावित करे। शुरुआत में generated files एक अलग draft/worktree/branch में रहें; सीधे production files या main branch overwrite न हों।

### 4. Isolated Test Runner
Generated code को network-disabled, time/resource-limited sandbox में चलाए। Tests में syntax, unit behavior, dependency audit और permission checks शामिल हों। Sandbox उपलब्ध न हो तो code execute न करे और manual review required बताए।

### 5. Approval Gate
Production integration, नई dependency, network access, file deletion, account changes, credentials, paid resource या phone/device action से पहले स्पष्ट user approval आवश्यक हो। कोई hidden auto-approval नहीं।

### 6. Rollback और Audit
हर बदलाव का diff, test report, dependency list और rollback point रखे। Failed tests पर tool disabled रहे और existing app behavior न बदले।

## चरणबद्ध implementation

- Phase A: capability registry और tool status UI/API (read-only)।
- Phase B: planner जो मौजूदा tools को चुन सके, पर कोई code execute न करे।
- Phase C: isolated code-generation drafts और automated tests।
- Phase D: explicit approval के बाद branch/PR में integration।
- Phase E: opt-in updates, monitoring और rollback।

## Acceptance criteria

- Existing chat, login, microphone, themes और avatar behavior में regression न हो।
- कोई paid service स्वतः call या enable न हो।
- Generated code production में स्वतः deploy न हो।
- हर tool की permissions और cost class दिखाई दे।
- Tests fail, sandbox missing या dependency untrusted होने पर safe failure हो।
- प्रत्येक feature को वास्तविक environment में जाँचे बिना "working" न कहा जाए।

## Current status

Specification committed on a feature branch. Runtime implementation, UI, API routes, sandbox execution, automated security checks और device verification अभी बाकी हैं। इसे completed feature न समझें।
