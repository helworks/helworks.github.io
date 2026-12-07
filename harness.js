(()=>{'use strict';
 const root=document.querySelector('#platform-list');if(!root)return;
 const keys=['pause','frameStep','input','memoryRead','memoryWrite','saveLoad','restartReplay','crossProcessRestore','timelineSeek','codeRerun','hotReload'];
 const featured=['pause','frameStep','saveLoad','restartReplay','timelineSeek','codeRerun'];
 const labels={pt:['Pausa','Avanço por frame','Controle de entrada','Leitura de memória','Escrita de memória','Save / load','Reinício + replay','Restaurar em outro processo','Navegar na timeline','Reexecutar código','Hot reload'],en:['Pause','Frame stepping','Input control','Memory read','Memory write','Save / load','Restart + replay','Cross-process restore','Timeline seek','Code rerun','Hot reload']};
 labels.es=['Pausa','Avance por fotogramas','Control de entrada','Lectura de memoria','Escritura de memoria','Guardar / cargar','Reinicio + reproducción','Restaurar en otro proceso','Recorrer la línea de tiempo','Volver a ejecutar código','Hot reload'];
 const statuses={pt:{verified:'Provado no Demo Disc',supported:'Disponível*',experimental:'Experimental',unsupported:'Não suportado',unverified:'Não verificado'},en:{verified:'Proven on Demo Disc',supported:'Available*',experimental:'Experimental',unsupported:'Not supported',unverified:'Unverified'}};
 statuses.es={verified:'Probado en el Demo Disc',supported:'Disponible*',experimental:'Experimental',unsupported:'No compatible',unverified:'Sin verificar'};
 const marks={verified:'●',supported:'✓',experimental:'~',unsupported:'−',unverified:'?'};
 const lang=()=>['en','es'].includes(document.documentElement.lang)?document.documentElement.lang:'pt',t=(pt,en)=>lang()==='es'?(window.HELWORKS_ES?.[pt]||pt):lang()==='en'?en:pt;
 const localized=(p,key)=>lang()==='es'?(p[key+'Es']||p[key]):lang()==='en'?(p[key+'En']||p[key]):p[key];
 const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 let data,active=null,errorNotice=null;const dialog=document.createElement('dialog');dialog.className='harness-dialog';dialog.dataset.noTranslate='';dialog.setAttribute('aria-labelledby','harness-title');document.body.append(dialog);
 const label=k=>labels[lang()][keys.indexOf(k)];
 const badge=c=>`<span class="harness-status" data-status="${esc(c.status)}"><span aria-hidden="true">${marks[c.status]}</span> ${statuses[lang()][c.status]}</span>`;
 const auditNote=()=>t('* Disponível na API, com requisitos de build e perfil. Auditoria de código; não é um novo teste do Demo Disc.','* Available in the API, subject to build and profile requirements. Source audit; not a new Demo Disc test.');
 function sourceText(source){if(typeof source==='string')return source;if(Array.isArray(source))return source.map(s=>typeof s==='string'?s:[s.path,(s.ranges||[]).map(r=>`${r.start}–${r.end}`).join(', '),s.sha256?`SHA-256 ${s.sha256}`:''].filter(Boolean).join(' · ')).join('\n');return JSON.stringify(source);}
 function fillDialog(p,selected){
  const platform=window.HELWORKS_CATALOG.find(x=>x.id===p.platform)?.name||p.platform;
  dialog.innerHTML=`<div class="dialog-top"><span>${t('RECURSOS DO HARNESS','HARNESS CAPABILITIES')}</span><button class="harness-close">${t('Fechar','Close')}</button></div><h2 id="harness-title">${esc(platform)}</h2><p><strong>${esc(localized(p,'harness'))}</strong><br>${esc(localized(p,'environment'))}</p><p class="harness-audit-note">${auditNote()} ${t('Os recursos pertencem ao harness indicado. Não certificam o console físico nem alteram o score.','These capabilities belong to the named harness. They do not certify physical hardware or change the score.')}</p><div class="harness-entries">${keys.map(k=>{const c=p.capabilities[k];return `<details class="harness-entry" data-feature="${k}" ${k===selected?'open':''}><summary><span>${label(k)}</span>${badge(c)}</summary><p>${esc(localized(c,'scope'))}</p><strong class="harness-source">${t('Fonte auditada','Audited source')}</strong><code class="harness-source">${esc(sourceText(c.source))}</code></details>`}).join('')}</div>`;
  dialog.querySelector('.harness-close').onclick=()=>dialog.close();
 }
 function open(p,feature){active={p,feature};fillDialog(p,feature);dialog.showModal();if(feature)dialog.querySelector(`[data-feature="${feature}"]`).scrollIntoView({block:'nearest'});}
 dialog.addEventListener('close',()=>{active=null});
 const shortStatus={pt:{verified:'OK',supported:'API',experimental:'Exp.',unsupported:'Não',unverified:'?'},en:{verified:'OK',supported:'API',experimental:'Exp.',unsupported:'No',unverified:'?'}};
 shortStatus.es={verified:'OK',supported:'API',experimental:'Exp.',unsupported:'No',unverified:'?'};
 function updateCoverage(){
  const platforms=window.HELWORKS_CATALOG.map(p=>data.platforms.find(h=>h.platform===p.id));
  for(const node of root.querySelectorAll('[data-harness-coverage]')){
   const fields=node.dataset.harnessCoverage==='all'?keys:[node.dataset.harnessCoverage];
   const total=platforms.length*fields.length;
   const available=platforms.reduce((n,p)=>n+fields.filter(k=>['supported','verified'].includes(p?.capabilities[k]?.status)).length,0);
   const value=total?`${Math.round(available/total*100)}% · ${available}/${total}`:'—';
   if(node.textContent!==value)node.textContent=value;
  }
 }
 function update(){
  if(!data){if(errorNotice){const message=t('Não foi possível carregar os recursos dos harnesses. Recarregue para tentar novamente.','Harness capabilities could not be loaded. Reload to retry.');if(errorNotice.textContent!==message)errorNotice.textContent=message;const unavailable=t('Indisponível','Unavailable');for(const cell of root.querySelectorAll('.harness-cell,.harness-all'))if(cell.textContent!==unavailable)cell.textContent=unavailable;}return;}const locale=lang();
  updateCoverage();
  for(const row of root.querySelectorAll('.platform-row')){
   if(row.dataset.harnessLocale===locale)continue;
   const p=data.platforms.find(x=>x.platform===row.dataset.platform);if(!p)continue;
   row.dataset.harnessLocale=locale;
   for(const cell of row.querySelectorAll('.harness-cell')){
    const k=cell.dataset.feature,c=p.capabilities[k],name=label(k)+' · '+statuses[locale][c.status];
    cell.innerHTML=`<button class="harness-table-flag" data-status="${esc(c.status)}" aria-label="${esc(name)}" title="${esc(name)}">${shortStatus[locale][c.status]}</button>`;
    cell.querySelector('button').onclick=()=>open(p,k);
   }
   const all=row.querySelector('.harness-all');all.innerHTML=`<button class="harness-table-more" aria-label="${esc(t('Todos os 11 recursos','All 11 capabilities')+' · '+localized(p,'harness'))}">${t('11 recursos','11 capabilities')}</button>`;all.querySelector('button').onclick=()=>open(p);
  }
 }
 new MutationObserver(update).observe(root,{childList:true,subtree:true});
 new MutationObserver(()=>{update();if(active){const opened=[...dialog.querySelectorAll('details[open]')].map(x=>x.dataset.feature);fillDialog(active.p,active.feature);for(const el of dialog.querySelectorAll('details'))el.open=opened.includes(el.dataset.feature);}}).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
 fetch('data/harnesses.json?v=pause-20261207a').then(r=>{if(!r.ok)throw Error(r.status);return r.json()}).then(d=>{data=d;update();}).catch(()=>{errorNotice=document.createElement('p');errorNotice.className='harness-load-error';errorNotice.dataset.noTranslate='';errorNotice.setAttribute('role','status');root.before(errorNotice);update();});
})();
