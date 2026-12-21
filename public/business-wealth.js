(() => {
  'use strict';
  const style = document.createElement('style');
  style.textContent = `
    .wealth-workspace{margin:12px 22px;padding:16px;border:1px solid #46547a;border-radius:18px;background:linear-gradient(135deg,#121f38f2,#1b2040f2);color:#f4f6ff}
    .wealth-workspace h2{margin:0;font-size:18px}.wealth-intro,.wealth-note{font-size:11px;color:#b7c3df;line-height:1.5}
    .wealth-tabs{display:flex;gap:7px;overflow:auto;margin:12px 0}.wealth-tabs button,.wealth-action{border:1px solid #48577a;border-radius:10px;padding:8px 11px;background:#202e4d;color:#eef2ff;font-size:11px;white-space:nowrap}
    .wealth-tabs button[aria-selected=true]{background:#5147a8;border-color:#887cff}
    .wealth-panel{display:none}.wealth-panel.active{display:block}
    .wealth-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:9px}
    .wealth-field{display:flex;flex-direction:column;gap:4px;font-size:10px;color:#c6d1e9}.wealth-field input,.wealth-field select,.wealth-field textarea{width:100%;min-width:0;border:1px solid #435273;border-radius:9px;padding:9px;background:#0d172b;color:#fff;font:inherit}
    .wealth-field textarea{min-height:68px;resize:vertical}.wealth-result{margin-top:10px;padding:11px;border:1px solid #425476;border-radius:11px;background:#0d172b;font-size:12px;white-space:pre-wrap;line-height:1.6}
    .wealth-actions{display:flex;gap:8px;flex-wrap:wrap;margin-top:10px}.wealth-disclaimer{margin-top:12px;padding:9px;border-left:3px solid #d6a64a;background:#30281988;color:#f1d9a8;font-size:10px;line-height:1.5}
    .wealth-journal{margin-top:12px;padding:10px;border:1px solid #425476;border-radius:11px;background:#101a30}.wealth-journal h3{margin:0 0 8px;font-size:13px}.wealth-journal-list{display:grid;gap:7px}.wealth-journal-entry{padding:8px;border-radius:8px;background:#1a2944;font-size:10px;line-height:1.5;color:#dce5fa}.wealth-journal-empty{font-size:10px;color:#aebbd6}
    @media(max-width:760px){.wealth-workspace{margin:9px 13px;padding:12px}.wealth-grid{grid-template-columns:1fr}}
  `;
  document.head.append(style);
  const host = document.createElement('section');
  host.className = 'wealth-workspace';
  host.id = 'businessWealth';
  host.innerHTML = `
    <h2>💼 Business & Wealth Studio</h2>
    <p class="wealth-intro">Business planning, money education और fictional-funds paper trading. इस शुरुआती संस्करण में कोई बैंक, broker या real-money transaction नहीं होता।</p>
    <div class="wealth-tabs" role="tablist" aria-label="Business and wealth tools">
      <button type="button" role="tab" data-wealth-tab="business" aria-selected="true">Business Planner</button>
      <button type="button" role="tab" data-wealth-tab="budget" aria-selected="false">Budget Planner</button>
      <button type="button" role="tab" data-wealth-tab="growth" aria-selected="false">Compound Calculator</button>
      <button type="button" role="tab" data-wealth-tab="paper" aria-selected="false">Paper Trading Lab</button>
    </div>
    <section class="wealth-panel active" data-wealth-panel="business">
      <div class="wealth-grid">
        <label class="wealth-field">Business idea<input id="wealthIdea" maxlength="100" placeholder="जैसे: local tiffin service"></label>
        <label class="wealth-field">Target customers<input id="wealthCustomers" maxlength="100" placeholder="किसकी समस्या हल होगी?"></label>
        <label class="wealth-field">One-time setup cost (₹)<input id="wealthSetup" type="number" min="0" max="100000000" value="10000"></label>
        <label class="wealth-field">Monthly fixed cost (₹)<input id="wealthFixed" type="number" min="0" max="100000000" value="3000"></label>
        <label class="wealth-field">Price per sale (₹)<input id="wealthPrice" type="number" min="0" max="10000000" value="100"></label>
        <label class="wealth-field">Cost per sale (₹)<input id="wealthUnitCost" type="number" min="0" max="10000000" value="60"></label>
        <label class="wealth-field">Expected sales per month<input id="wealthSales" type="number" min="0" max="10000000" value="150"></label>
        <label class="wealth-field">Main risk<input id="wealthRisk" maxlength="160" placeholder="जैसे: customer demand अनिश्चित"></label>
      </div>
      <div class="wealth-actions"><button class="wealth-action" id="wealthBusinessCalc" type="button">Estimate plan</button><button class="wealth-action" id="wealthBusinessSave" type="button">Approve & keep draft</button></div>
      <div class="wealth-result" id="wealthBusinessResult" aria-live="polite">अपने अनुमान भरें और Estimate plan दबाएँ।</div>
    </section>
    <section class="wealth-panel" data-wealth-panel="budget">
      <div class="wealth-grid">
        <label class="wealth-field">Monthly income (₹)<input id="wealthIncome" type="number" min="0" max="100000000" value="20000"></label>
        <label class="wealth-field">Needs / essentials (₹)<input id="wealthNeeds" type="number" min="0" max="100000000" value="10000"></label>
        <label class="wealth-field">Wants / flexible spending (₹)<input id="wealthWants" type="number" min="0" max="100000000" value="5000"></label>
        <label class="wealth-field">Savings goal per month (₹)<input id="wealthSavings" type="number" min="0" max="100000000" value="3000"></label>
      </div>
      <div class="wealth-actions"><button class="wealth-action" id="wealthBudgetCalc" type="button">Review budget</button></div>
      <div class="wealth-result" id="wealthBudgetResult" aria-live="polite">अपना monthly budget भरें।</div>
    </section>
    <section class="wealth-panel" data-wealth-panel="growth">
      <p class="wealth-note">यह केवल गणितीय उदाहरण है, किसी निवेश उत्पाद का अनुमान या रिटर्न का वादा नहीं।</p>
      <div class="wealth-grid">
        <label class="wealth-field">Starting amount (₹)<input id="wealthPrincipal" type="number" min="0" max="100000000" value="1000"></label>
        <label class="wealth-field">Monthly contribution (₹)<input id="wealthContribution" type="number" min="0" max="10000000" value="500"></label>
        <label class="wealth-field">Illustrative annual rate (%)<input id="wealthRate" type="number" min="0" max="30" step="0.1" value="5"></label>
        <label class="wealth-field">Years<input id="wealthYears" type="number" min="1" max="50" value="5"></label>
      </div>
      <div class="wealth-actions"><button class="wealth-action" id="wealthGrowthCalc" type="button">Calculate example</button></div>
      <div class="wealth-result" id="wealthGrowthResult" aria-live="polite">सिर्फ illustrative calculation; actual results अलग हो सकते हैं।</div>
    </section>
    <section class="wealth-panel" data-wealth-panel="paper">
      <p class="wealth-note">सिर्फ fictional balance से अभ्यास। कोई live price, buy/sell signal, broker link या वास्तविक order नहीं।</p>
      <div class="wealth-grid">
        <label class="wealth-field">Practice asset name (fictional)<input id="wealthAsset" maxlength="50" placeholder="उदाहरण: DEMO-ABC"></label>
        <label class="wealth-field">Fictional unit price (₹)<input id="wealthAssetPrice" type="number" min="0.01" max="10000000" step="0.01" value="100"></label>
        <label class="wealth-field">Units to simulate<input id="wealthUnits" type="number" min="0.01" max="1000000" step="0.01" value="1"></label>
        <label class="wealth-field">Practice action<select id="wealthPaperAction"><option value="buy">Simulate buy</option><option value="sell">Simulate sell (only against practice units)</option></select></label>
      </div>
      <div class="wealth-actions"><button class="wealth-action" id="wealthPaperRun" type="button">Run paper simulation</button><button class="wealth-action" id="wealthPaperReset" type="button">Reset fictional account</button></div>
      <div class="wealth-result" id="wealthPaperResult" aria-live="polite">Fictional balance: ₹10,000.00. कोई असली पैसा नहीं।</div>
      <div class="wealth-journal" aria-live="polite"><h3>Paper Trade Journal · Session only</h3><div class="wealth-journal-list" id="wealthPaperJournal"><div class="wealth-journal-empty">अभी कोई practice entry नहीं है।</div></div></div>
    </section>
    <div class="wealth-disclaimer">सुरक्षा: UJ AI इस module से असली ट्रेड, निवेश, पैसे का transfer या broker account action नहीं कर सकता। यह सीखने और planning के लिए है। किसी भी वास्तविक वित्तीय निर्णय में अभिभावक और योग्य, regulated professional की मदद लें।</div>
  `;
  const anchor = document.querySelector('.mode-row');
  if (anchor?.parentNode) anchor.insertAdjacentElement('afterend', host);
  else document.body.prepend(host);

  const number = id => {
    const value = Number(document.getElementById(id)?.value);
    return Number.isFinite(value) && value >= 0 ? value : NaN;
  };
  const money = value => new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR',maximumFractionDigits:2}).format(value);
  const show = (id, text) => { const el=document.getElementById(id); if(el) el.textContent=text; };
  let paperBalance = 10000;
  const paperHoldings = new Map();
  const paperJournal = [];
  const renderPaperJournal = () => {
    const list=document.getElementById('wealthPaperJournal');
    if (!list) return;
    list.replaceChildren();
    if (!paperJournal.length) { const empty=document.createElement('div'); empty.className='wealth-journal-empty'; empty.textContent='अभी कोई practice entry नहीं है।'; list.append(empty); return; }
    [...paperJournal].reverse().forEach(entry => {
      const item=document.createElement('div'); item.className='wealth-journal-entry';
      item.textContent=`${entry.at} · ${entry.action} ${entry.units} ${entry.asset} @ ${money(entry.price)} · fictional cash: ${money(entry.balance)}`;
      list.append(item);
    });
  };
  let lastBusinessDraft = null;
  host.querySelectorAll('[data-wealth-tab]').forEach(tab => tab.addEventListener('click', () => {
    host.querySelectorAll('[data-wealth-tab]').forEach(item => item.setAttribute('aria-selected',String(item===tab)));
    host.querySelectorAll('[data-wealth-panel]').forEach(panel => panel.classList.toggle('active',panel.dataset.wealthPanel===tab.dataset.wealthTab));
  }));
  document.getElementById('wealthBusinessCalc').addEventListener('click', () => {
    const setup=number('wealthSetup'), fixed=number('wealthFixed'), price=number('wealthPrice'), cost=number('wealthUnitCost'), sales=number('wealthSales');
    if (![setup,fixed,price,cost,sales].every(Number.isFinite) || !document.getElementById('wealthIdea').value.trim() || price < cost) { show('wealthBusinessResult','कृपया valid values दें, business idea लिखें और selling price को unit cost से कम न रखें।'); return; }
    const revenue=price*sales, variable=cost*sales, operating=revenue-variable-fixed, breakEven=price>cost?Math.ceil(fixed/(price-cost)):null;
    lastBusinessDraft={idea:document.getElementById('wealthIdea').value.trim(),customers:document.getElementById('wealthCustomers').value.trim(),setup,fixed,price,cost,sales,risk:document.getElementById('wealthRisk').value.trim(),revenue,operating,breakEven};
    show('wealthBusinessResult',`Draft estimate — ${lastBusinessDraft.idea}\nTarget customers: ${lastBusinessDraft.customers||'अभी तय नहीं'}\nOne-time setup: ${money(setup)}\nEstimated monthly revenue: ${money(revenue)}\nEstimated monthly operating surplus/deficit before tax and other costs: ${money(operating)}\nBreak-even sales/month (fixed costs only): ${breakEven===null?'Not calculable':breakEven}\nMain risk: ${lastBusinessDraft.risk||'अभी assess नहीं किया'}\n\nये user-entered assumptions हैं, market research या profit guarantee नहीं। Taxes, delivery, marketing, returns और demand validation अलग से जाँचें।`);
  });
  document.getElementById('wealthBusinessSave').addEventListener('click', () => {
    if (!lastBusinessDraft) { show('wealthBusinessResult','पहले Estimate plan बनाएँ।'); return; }
    if (!window.confirm('क्या इस business draft को केवल इसी खुले session में रखना मंजूर है? कोई cloud save या sharing नहीं होगी।')) return;
    show('wealthBusinessResult',document.getElementById('wealthBusinessResult').textContent+'\n\n✓ आपकी अनुमति मिली। Draft केवल इस खुले session की memory में रखा गया है; page बंद होने पर हट जाएगा।');
  });
  document.getElementById('wealthBudgetCalc').addEventListener('click', () => {
    const income=number('wealthIncome'), needs=number('wealthNeeds'), wants=number('wealthWants'), savings=number('wealthSavings');
    if (![income,needs,wants,savings].every(Number.isFinite)) { show('wealthBudgetResult','कृपया सभी रकम सही भरें।'); return; }
    const remaining=income-needs-wants-savings;
    show('wealthBudgetResult',`Monthly total planned: ${money(needs+wants+savings)}\nRemaining: ${money(remaining)}\n${remaining<0?'खर्च और savings target income से अधिक हैं; इन्हें दोबारा देखें।':'यह एक draft budget है। जरूरी खर्च और अनियमित खर्च भी शामिल करें।'}\n\nयह किसी खर्च को कम करने का आदेश नहीं—अपनी वास्तविक जरूरतों के अनुसार बदलें।`);
  });
  document.getElementById('wealthGrowthCalc').addEventListener('click', () => {
    const principal=number('wealthPrincipal'), monthly=number('wealthContribution'), rate=number('wealthRate'), years=number('wealthYears');
    if (![principal,monthly,rate,years].every(Number.isFinite) || years<1 || years>50 || rate>30) { show('wealthGrowthResult','Valid values भरें (years 1–50, annual example rate 0–30%).'); return; }
    const months=Math.round(years*12), r=Math.pow(1+rate/100,1/12)-1;
    const future=principal*Math.pow(1+r,months)+(r===0?monthly*months:monthly*(Math.pow(1+r,months)-1)/r);
    show('wealthGrowthResult',`Illustrative ending value: ${money(future)}\nTotal contributions: ${money(principal+monthly*months)}\nIllustrative growth: ${money(future-principal-monthly*months)}\n\nAssumes a constant rate compounded monthly, contributions at month-end, no taxes/fees/inflation and no volatility. Real returns can be lower or negative; this is not a forecast or recommendation.`);
  });
  document.getElementById('wealthPaperRun').addEventListener('click', () => {
    const asset=document.getElementById('wealthAsset').value.trim().toUpperCase(), price=number('wealthAssetPrice'), units=number('wealthUnits'), action=document.getElementById('wealthPaperAction').value;
    if (!asset || !Number.isFinite(price) || price<=0 || !Number.isFinite(units) || units<=0) { show('wealthPaperResult','Asset label, positive fictional price और units भरें।'); return; }
    const value=price*units, held=paperHoldings.get(asset)||0;
    if (action==='buy') {
      if (value>paperBalance) { show('wealthPaperResult','Fictional balance पर्याप्त नहीं है। Simulation बदला नहीं गया।'); return; }
      paperBalance-=value; paperHoldings.set(asset,held+units);
    } else {
      if (units>held) { show('wealthPaperResult','इतनी fictional units आपके practice account में नहीं हैं।'); return; }
      paperBalance+=value; paperHoldings.set(asset,held-units);
    }
    paperJournal.push({at:new Date().toLocaleString(),action:action.toUpperCase(),asset,units,price,balance:paperBalance});
    if (paperJournal.length>50) paperJournal.shift();
    renderPaperJournal();
    const lines=[...paperHoldings].filter(([,qty])=>qty>0).map(([name,qty])=>name+': '+qty+' units').join('\n')||'कोई holdings नहीं';
    show('wealthPaperResult',`PAPER ONLY — कोई असली order नहीं\nAction: ${action.toUpperCase()} ${units} × ${money(price)} (${asset})\nFictional cash balance: ${money(paperBalance)}\nPractice holdings:\n${lines}\n\nयह price आपने खुद भरा है; यह live market data नहीं है।`);
  });
  document.getElementById('wealthPaperReset').addEventListener('click', () => {
    if (!window.confirm('Fictional practice account reset करें?')) return;
    paperBalance=10000; paperHoldings.clear(); paperJournal.length=0; renderPaperJournal(); show('wealthPaperResult','Fictional balance reset: ₹10,000.00. कोई असली पैसा नहीं।');
  });
})();