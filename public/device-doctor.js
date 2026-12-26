/* UJ AI Device Doctor — guided, non-invasive troubleshooting.
 * This tool does not scan device internals, bypass Activation Lock, or run repairs.
 */
(() => {
  'use strict';
  if (document.getElementById('ujDeviceDoctor')) return;

  const style = document.createElement('style');
  style.textContent = `
    #ujDoctorLaunch{position:fixed;right:16px;bottom:92px;z-index:9998;border:1px solid #6577ff;background:#171b35;color:#fff;border-radius:999px;padding:11px 15px;font:600 14px system-ui;box-shadow:0 8px 28px #0005}
    #ujDeviceDoctor{position:fixed;inset:0;z-index:9999;background:#080b16ed;display:none;align-items:center;justify-content:center;padding:16px;font:15px/1.5 system-ui;color:#f5f6ff}
    #ujDeviceDoctor[aria-hidden="false"]{display:flex}
    #ujDeviceDoctor .ujd-card{width:min(560px,100%);max-height:88vh;overflow:auto;background:#151a2c;border:1px solid #48517c;border-radius:18px;padding:20px;box-shadow:0 20px 70px #0009}
    #ujDeviceDoctor h2{margin:0 0 8px;font-size:21px}#ujDeviceDoctor p{color:#d2d7ef}
    #ujDeviceDoctor button,#ujDeviceDoctor select{font:inherit;border-radius:10px;padding:10px;border:1px solid #59658f;background:#222944;color:white}
    #ujDeviceDoctor .ujd-actions{display:flex;gap:8px;flex-wrap:wrap;margin-top:14px}
    #ujDeviceDoctor .ujd-result{background:#202945;border-radius:12px;padding:12px;margin-top:12px}
    #ujDeviceDoctor .ujd-warn{border-left:3px solid #f0b44c;padding:8px 12px;background:#352c1c}
  `;
  document.head.appendChild(style);

  const launch = document.createElement('button');
  launch.id = 'ujDoctorLaunch';
  launch.type = 'button';
  launch.textContent = '🔧 Device Doctor';
  launch.setAttribute('aria-haspopup', 'dialog');
  document.body.appendChild(launch);

  const panel = document.createElement('section');
  panel.id = 'ujDeviceDoctor';
  panel.setAttribute('role', 'dialog');
  panel.setAttribute('aria-modal', 'true');
  panel.setAttribute('aria-hidden', 'true');
  panel.setAttribute('aria-labelledby', 'ujdTitle');
  panel.innerHTML = `
    <div class="ujd-card">
      <h2 id="ujdTitle">🔧 UJ AI Device Doctor</h2>
      <p>फोन की समस्या समझने के लिए सुरक्षित, step-by-step मार्गदर्शन। यह ऐप हार्डवेयर स्कैन या अपने-आप मरम्मत नहीं करता।</p>
      <label for="ujdDevice">डिवाइस चुनें</label><br>
      <select id="ujdDevice"><option value="iphone">iPhone</option><option value="android">Android</option></select>
      <br><br><label for="ujdIssue">समस्या चुनें</label><br>
      <select id="ujdIssue">
        <option value="boot">Apple logo / Boot Loop</option>
        <option value="recovery">Recovery Mode</option>
        <option value="battery">चार्ज नहीं हो रहा</option>
        <option value="heat">फोन बहुत गर्म हो रहा है</option>
        <option value="mic">Microphone काम नहीं कर रहा</option>
        <option value="network">Network / Wi-Fi समस्या</option>
      </select>
      <div id="ujdResult" class="ujd-result" aria-live="polite">डिवाइस और समस्या चुनकर “जाँच के कदम दिखाएँ” दबाएँ।</div>
      <div class="ujd-actions">
        <button id="ujdCheck" type="button">जाँच के कदम दिखाएँ</button>
        <button id="ujdClose" type="button">बंद करें</button>
      </div>
      <p class="ujd-warn">सुरक्षा: डेटा मिटाने वाला Restore/Factory Reset अंतिम विकल्प है। पहले बैकअप और सही मालिक के Apple/Google खाते की पुष्टि करें। Activation Lock या account lock को bypass करने के निर्देश नहीं दिए जाते।</p>
    </div>`;
  document.body.appendChild(panel);

  const guidance = {
    iphone: {
      boot: 'iPhone को भरोसेमंद wall charger और केबल से 60 मिनट चार्ज करें। iPhone 8 या बाद के मॉडल पर Volume Up दबाकर छोड़ें, Volume Down दबाकर छोड़ें, फिर Side button दबाए रखें। बार-बार boot loop हो तो कंप्यूटर पर Finder / Apple Devices / iTunes में पहले Update चुनें। Update विफल हो तो Apple Support या अधिकृत सेवा केंद्र से जाँच कराएँ।',
      recovery: 'कंप्यूटर पर Finder (Mac) या Apple Devices/iTunes (Windows) खोलें और पहले Update चुनें। Restore डेटा मिटाता है। Restore से पहले बैकअप और पहले से जुड़े Apple Account की जानकारी सुनिश्चित करें।',
      battery: 'दूसरी अच्छी केबल, adapter और wall outlet आजमाएँ; charging port में धातु/तरल न डालें। लगातार समस्या हो तो बैटरी/port की अधिकृत जाँच कराएँ।',
      heat: 'चार्जर हटाएँ, फोन बंद होने दें और ठंडी, सूखी जगह रखें। फ्रिज/पानी का उपयोग न करें। सूजन, गंध या असामान्य गर्मी हो तो उपयोग बंद कर सेवा केंद्र जाएँ।',
      mic: 'Case हटाकर mic openings साफ-सुथरे सूखे मुलायम ब्रश से बाहर से साफ करें। Voice Memos/Camera में टेस्ट करें और ऐप permissions जाँचें।',
      network: 'Airplane Mode चालू-बंद करें, फोन restart करें और iOS/network settings अपडेट जाँचें। Network Reset से saved Wi-Fi passwords हट सकते हैं।'
    },
    android: {
      boot: 'फोन को सही wall charger से 30–60 मिनट चार्ज करें। फिर मॉडल के आधिकारिक force-restart निर्देश देखें। बार-बार restart हो तो सुरक्षित मोड/अधिकृत सेवा जाँच लें; Factory Reset से डेटा मिटता है।',
      recovery: 'Recovery menu में विकल्प बिना समझे न चुनें। Wipe data/Factory reset डेटा मिटाता है। निर्माता की आधिकारिक सहायता या सेवा केंद्र लें।',
      battery: 'दूसरी प्रमाणित केबल/adapter और wall outlet आजमाएँ। Port में वस्तु न डालें। चार्जिंग न सुधरे तो बैटरी/port जाँच कराएँ।',
      heat: 'चार्जर हटाएँ, भारी ऐप बंद करें और फोन को ठंडी, सूखी जगह रखें। सूजन या असामान्य गर्मी हो तो उपयोग बंद करें।',
      mic: 'Settings में Microphone permission जाँचें और Recorder ऐप से टेस्ट करें। Case हटाकर mic opening को सूखे मुलायम ब्रश से साफ करें।',
      network: 'Airplane Mode toggle करें, restart करें, SIM दोबारा बैठाएँ और carrier outage/APN सेटिंग जाँचें।'
    }
  };

  launch.addEventListener('click', () => { panel.setAttribute('aria-hidden', 'false'); document.getElementById('ujdDevice').focus(); });
  document.getElementById('ujdClose').addEventListener('click', () => { panel.setAttribute('aria-hidden', 'true'); launch.focus(); });
  document.getElementById('ujdCheck').addEventListener('click', () => {
    const device = document.getElementById('ujdDevice').value;
    const issue = document.getElementById('ujdIssue').value;
    document.getElementById('ujdResult').textContent = guidance[device][issue];
  });
  panel.addEventListener('click', event => { if (event.target === panel) panel.setAttribute('aria-hidden', 'true'); });
})();
