/* UJ AI Device Doctor: interactive guided diagnostics + handoff to the real UJ chat. */
(() => {
  'use strict';
  if (document.getElementById('ujDeviceDoctor')) return;
  const guide = {
    iphone: {
      boot: [
        ['स्थिति पहचानें','क्या Apple लोगो आता है, फिर स्क्रीन काली होकर दोबारा लोगो आता है? यदि हाँ, यह boot loop हो सकता है।'],
        ['सुरक्षित चार्जिंग','अच्छी wall adapter और केबल से 60 मिनट चार्ज करें। Power bank की जगह wall charger आजमाएँ।'],
        ['Force restart','Volume Up दबाकर तुरंत छोड़ें, Volume Down दबाकर छोड़ें, फिर Side button दबाए रखें जब तक Apple लोगो न दिखे।'],
        ['Recovery update','यदि loop जारी है, Mac Finder या Windows Apple Devices/iTunes में iPhone चुनकर पहले Update आजमाएँ। Restore अभी न चुनें—वह डेटा मिटाता है।'],
        ['कब सेवा चाहिए','Update उपलब्ध न हो/असफल हो या loop जारी रहे तो Apple Support/अधिकृत सेवा केंद्र से battery और hardware जाँच कराएँ।']
      ],
      recovery: [
        ['कनेक्शन','iPhone को Mac Finder या Windows Apple Devices/iTunes वाले कंप्यूटर से जोड़ें। Android फोन यह Restore/Update नहीं कर सकता।'],
        ['पहले Update','कंप्यूटर पर iPhone चुनें और Update चुनें। इससे iOS दोबारा install करने की कोशिश होती है और सामान्यतः डेटा बचाने का प्रयास रहता है।'],
        ['Restore की चेतावनी','Restore डेटा मिटाता है और Activation Lock पर पहले से जुड़े Apple Account की जरूरत पड़ सकती है।'],
        ['अगला कदम','Update विफल हो तो Apple Support/अधिकृत सेवा केंद्र से मदद लें।']
      ],
      battery: [['चार्जर जाँचें','दूसरी भरोसेमंद केबल, adapter और wall outlet आजमाएँ।'],['Port सुरक्षा','Port में धातु, तरल या नुकीली वस्तु न डालें।'],['सेवा','फिर भी चार्ज न हो तो battery/charging port की जाँच कराएँ।']],
      heat: [['चार्ज हटाएँ','असामान्य गर्मी पर चार्जर हटाएँ और फोन का उपयोग रोकें।'],['ठंडा होने दें','सूखी, हवादार जगह रखें; फ्रिज/पानी का उपयोग न करें।'],['सेवा','सूजन, गंध या लगातार गर्मी हो तो दोबारा चालू/चार्ज न करें और सेवा लें।']],
      mic: [['Permission','Settings में संबंधित ऐप की Microphone permission देखें।'],['टेस्ट','Voice Memos/Recorder से रिकॉर्डिंग जाँचें।'],['सफाई','Case हटाएँ; mic opening को सूखे मुलायम ब्रश से बाहर से साफ करें।']],
      network: [['Airplane Mode','Airplane Mode चालू-बंद करें और फोन restart करें।'],['Network जाँचें','दूसरे Wi-Fi/network से तुलना करें और carrier outage देखें।'],['Reset चेतावनी','Network Reset से saved Wi-Fi passwords हट सकते हैं। इसे तभी करें जब पासवर्ड उपलब्ध हों।']]
    },
    android: {
      boot: [['चार्ज','भरोसेमंद wall charger से 30–60 मिनट चार्ज करें।'],['Force restart','अपने फोन निर्माता के आधिकारिक मॉडल-विशिष्ट restart निर्देश अपनाएँ।'],['Safe mode/सेवा','Loop जारी हो तो निर्माता की सहायता लें। Factory Reset डेटा मिटाता है।']],
      recovery: [['सावधानी','Recovery menu में विकल्प बिना समझे न चुनें।'],['डेटा चेतावनी','Wipe data/Factory reset डेटा मिटाता है; पहले बैकअप और Google खाते की पुष्टि करें।'],['सहायता','मॉडल-विशिष्ट निर्देश निर्माता की आधिकारिक सहायता से लें।']],
      battery: [['चार्जर जाँचें','दूसरी प्रमाणित केबल, adapter और wall outlet आजमाएँ।'],['Port सुरक्षा','Port में वस्तु/तरल न डालें।'],['सेवा','चार्ज न हो तो battery/port जाँच कराएँ।']],
      heat: [['चार्ज हटाएँ','बहुत गर्म होने पर चार्जर हटाएँ और भारी ऐप बंद करें।'],['ठंडा होने दें','ठंडी, सूखी जगह रखें; फ्रिज/पानी न लगाएँ।'],['सेवा','सूजन या असामान्य गर्मी पर उपयोग बंद करें।']],
      mic: [['Permission','Settings में Microphone permission जाँचें।'],['टेस्ट','Recorder ऐप से टेस्ट करें।'],['सफाई','Case हटाकर mic opening को सूखे मुलायम ब्रश से साफ करें।']],
      network: [['Airplane Mode','Airplane Mode चालू-बंद करें और restart करें।'],['SIM/Wi-Fi','SIM सही लगी है और दूसरे network पर भी समस्या है या नहीं जाँचें।'],['Carrier','Carrier outage और APN सेटिंग देखें।']]
    }
  };
  const labels = {boot:'Apple logo / Boot Loop',recovery:'Recovery Mode',battery:'चार्ज नहीं हो रहा',heat:'फोन गर्म हो रहा है',mic:'Microphone काम नहीं कर रहा',network:'Network / Wi-Fi समस्या'};
  const css = document.createElement('style');
  css.textContent = `
    #ujDoctorLaunch{position:fixed;right:16px;bottom:92px;z-index:9998;border:1px solid #6577ff;background:#171b35;color:#fff;border-radius:999px;padding:11px 15px;font:600 14px system-ui;box-shadow:0 8px 28px #0005}
    #ujDeviceDoctor{position:fixed;inset:0;z-index:9999;background:#080b16ed;display:none;align-items:center;justify-content:center;padding:14px;font:15px/1.5 system-ui;color:#f5f6ff}
    #ujDeviceDoctor[aria-hidden="false"]{display:flex}#ujDeviceDoctor .ujd-card{width:min(560px,100%);max-height:90vh;overflow:auto;background:#151a2c;border:1px solid #48517c;border-radius:18px;padding:19px;box-shadow:0 20px 70px #0009}
    #ujDeviceDoctor h2{margin:0 0 8px;font-size:21px}#ujDeviceDoctor p{color:#d2d7ef}#ujDeviceDoctor button,#ujDeviceDoctor select{font:inherit;border-radius:10px;padding:10px;border:1px solid #59658f;background:#222944;color:white;max-width:100%}
    #ujDeviceDoctor .ujd-actions{display:flex;gap:8px;flex-wrap:wrap;margin-top:14px}#ujDeviceDoctor .ujd-result{background:#202945;border-radius:12px;padding:14px;margin-top:12px;min-height:110px}
    #ujDeviceDoctor .ujd-warn{border-left:3px solid #f0b44c;padding:8px 12px;background:#352c1c}#ujDeviceDoctor .ujd-muted{font-size:13px;color:#b9c2e6}
  `;
  document.head.appendChild(css);
  const launch = document.createElement('button');
  launch.id='ujDoctorLaunch';launch.type='button';launch.textContent='🔧 Device Doctor';launch.setAttribute('aria-haspopup','dialog');document.body.appendChild(launch);
  const panel=document.createElement('section');panel.id='ujDeviceDoctor';panel.setAttribute('role','dialog');panel.setAttribute('aria-modal','true');panel.setAttribute('aria-hidden','true');panel.setAttribute('aria-labelledby','ujdTitle');
  panel.innerHTML=`<div class="ujd-card"><h2 id="ujdTitle">🔧 UJ AI Device Doctor</h2>
    <p>यह guided troubleshooting है: हर step करके परिणाम बताइए। UJ AI आपकी रिपोर्ट लेकर मुख्य AI chat में आगे मदद करेगा।</p>
    <label for="ujdDevice">डिवाइस</label><br><select id="ujdDevice"><option value="iphone">iPhone</option><option value="android">Android</option></select>
    <br><br><label for="ujdIssue">समस्या</label><br><select id="ujdIssue">${Object.entries(labels).map(([k,v])=>`<option value="${k}">${v}</option>`).join('')}</select>
    <div class="ujd-result" id="ujdResult" aria-live="polite">शुरू करने के लिए समस्या चुनें और “जाँच शुरू करें” दबाएँ।</div>
    <p class="ujd-muted" id="ujdProgress">अभी कोई जाँच शुरू नहीं हुई।</p>
    <div class="ujd-actions"><button id="ujdStart" type="button">जाँच शुरू करें</button><button id="ujdBack" type="button" disabled>पिछला</button><button id="ujdNext" type="button" disabled>अगला</button></div>
    <div class="ujd-actions"><button id="ujdDone" type="button" disabled>समस्या ठीक हुई</button><button id="ujdNotDone" type="button" disabled>अभी ठीक नहीं हुई</button><button id="ujdAsk" type="button">UJ AI से विस्तार में पूछें</button><button id="ujdClose" type="button">बंद करें</button></div>
    <p class="ujd-warn">सुरक्षा: Restore/Factory Reset डेटा मिटा सकता है। Activation Lock या Apple/Google account lock bypass नहीं किया जाता। यह वेब ऐप hardware को खुद repair या iPhone को Android से restore नहीं कर सकता।</p></div>`;
  document.body.appendChild(panel);
  let step=0, active=false;
  const $=id=>document.getElementById(id);
  const device=()=> $('ujdDevice').value, issue=()=> $('ujdIssue').value, steps=()=>guide[device()][issue()];
  function render(){
    if(!active){$('ujdResult').textContent='जाँच शुरू करने के लिए “जाँच शुरू करें” दबाएँ।';$('ujdProgress').textContent='अभी कोई जाँच शुरू नहीं हुई।';$('ujdBack').disabled=true;$('ujdNext').disabled=true;$('ujdDone').disabled=true;$('ujdNotDone').disabled=true;return;}
    const item=steps()[step];$('ujdResult').replaceChildren();
    const h=document.createElement('strong');h.textContent=item[0];const p=document.createElement('p');p.textContent=item[1];$('ujdResult').append(h,p);
    $('ujdProgress').textContent=`Step ${step+1} / ${steps().length} · ${labels[issue()]}`;
    $('ujdBack').disabled=step===0;$('ujdNext').disabled=step===steps().length-1;$('ujdDone').disabled=false;$('ujdNotDone').disabled=false;
  }
  function report(outcome){
    const info={device:device(),issue:labels[issue()],step:step+1,totalSteps:steps().length,outcome,userAgent:navigator.userAgent,platform:navigator.platform||'unknown'};
    const msg='UJ AI Device Doctor रिपोर्ट:\n'+JSON.stringify(info,null,2)+'\nकृपया इस रिपोर्ट के आधार पर सुरक्षित अगला troubleshooting step बताएं। कोई data-erasing reset सुझाने से पहले चेतावनी दें।';
    window.dispatchEvent(new CustomEvent('uj-device-doctor-ask',{detail:{message:msg}}));
    $('ujdResult').textContent=outcome==='resolved'?'बहुत अच्छा—आपने समस्या ठीक होने की पुष्टि की।':'रिपोर्ट UJ AI chat को भेजी जा रही है ताकि आगे के steps मिल सकें।';
  }
  launch.addEventListener('click',()=>{panel.setAttribute('aria-hidden','false');$('ujdDevice').focus();});
  $('ujdClose').addEventListener('click',()=>{panel.setAttribute('aria-hidden','true');launch.focus();});
  $('ujdStart').addEventListener('click',()=>{active=true;step=0;render();});
  $('ujdBack').addEventListener('click',()=>{step=Math.max(0,step-1);render();});
  $('ujdNext').addEventListener('click',()=>{step=Math.min(steps().length-1,step+1);render();});
  $('ujdDone').addEventListener('click',()=>report('resolved'));
  $('ujdNotDone').addEventListener('click',()=>report('not_resolved'));
  $('ujdAsk').addEventListener('click',()=>report('needs_more_help'));
  $('ujdDevice').addEventListener('change',()=>{active=false;render();});
  $('ujdIssue').addEventListener('change',()=>{active=false;render();});
  panel.addEventListener('click',e=>{if(e.target===panel)panel.setAttribute('aria-hidden','true');});
})();
