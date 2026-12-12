const $=s=>document.querySelector(s);
const KEY='ujai.social.drafts.v1';
function drafts(){try{const v=JSON.parse(localStorage.getItem(KEY)||'[]');return Array.isArray(v)?v:[]}catch{return []}}
function status(t){$('#draftStatus').textContent=t}
function escapeHtml(value){return String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))}
function renderDrafts(){
 const all=drafts();$('#draftCount').textContent=all.length+' drafts';
 const list=$('#draftList');
 if(!all.length){list.innerHTML='<p class="muted">अभी कोई draft save नहीं है।</p>';return}
 list.innerHTML=all.map(d=>`<article class="draft-item" data-id="${Number(d.id)}"><div class="draft-copy"><strong>${escapeHtml(d.title||'Untitled draft')}</strong><small>${escapeHtml(d.platform||'Other')} · ${escapeHtml(new Date(d.createdAt||Date.now()).toLocaleString())}</small><p>${escapeHtml(d.body||'').slice(0,220)}</p></div><div class="draft-actions"><button class="secondary" data-action="open" type="button">Open</button><button class="secondary" data-action="copy" type="button">Copy</button><button class="secondary" data-action="delete" type="button">Delete</button></div></article>`).join('');
}
$('#saveDraft').addEventListener('click',()=>{
 const title=$('#draftTitle').value.trim(),body=$('#draftText').value.trim();
 if(!title&&!body){status('पहले title या caption लिखें।');return}
 const all=drafts();all.unshift({id:Date.now(),platform:$('#platform').value,title,body,createdAt:new Date().toISOString()});
 try{localStorage.setItem(KEY,JSON.stringify(all.slice(0,50)));status('Draft इस device पर save हो गया। अभी publish नहीं हुआ है।');renderDrafts()}
 catch{status('Device storage भर गया है। पुराने drafts हटाकर फिर कोशिश करें।')}
});
$('#copyDraft').addEventListener('click',async()=>{
 const value=[$('#draftTitle').value.trim(),$('#draftText').value.trim()].filter(Boolean).join('\n\n');
 if(!value){status('Copy करने के लिए content लिखें।');return}
 try{await navigator.clipboard.writeText(value);status('Content copied.')}catch{status('Clipboard उपलब्ध नहीं; text select करके copy करें।')}
});
$('#clearDraft').addEventListener('click',()=>{$('#draftTitle').value='';$('#draftText').value='';status('Editor साफ़ कर दिया गया।')});
$('#draftList').addEventListener('click',async event=>{
 const button=event.target.closest('button[data-action]');if(!button)return;
 const item=button.closest('.draft-item');const id=Number(item?.dataset.id);const all=drafts();const draft=all.find(d=>Number(d.id)===id);if(!draft)return;
 if(button.dataset.action==='open'){$('#platform').value=draft.platform||'Other';$('#draftTitle').value=draft.title||'';$('#draftText').value=draft.body||'';status('Draft editor में खोल दिया गया।');window.scrollTo({top:document.querySelector('.composer').offsetTop,behavior:'smooth'});}
 if(button.dataset.action==='delete'){localStorage.setItem(KEY,JSON.stringify(all.filter(d=>Number(d.id)!==id)));status('Draft हटा दिया गया।');renderDrafts();}
 if(button.dataset.action==='copy'){try{await navigator.clipboard.writeText([draft.title,draft.body].filter(Boolean).join('\n\n'));status('Draft copied.')}catch{status('Clipboard उपलब्ध नहीं।')}}
});
renderDrafts();
