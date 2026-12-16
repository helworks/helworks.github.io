(()=>{'use strict';
 const root=document.querySelector('#platform-list');if(!root)return;
 const keys=['pause','frameStep','input','memoryRead','memoryWrite','saveLoad','restartReplay','crossProcessRestore','timelineSeek','codeRerun','hotReload','gpuTracing'];
 const featured=['pause','frameStep','saveLoad','restartReplay','timelineSeek','codeRerun'];
 const labels={pt:['Pausa','Avanço por frame','Controle de entrada','Leitura de memória','Escrita de memória','Save / load','Reinício + replay','Restaurar em outro processo','Navegar na timeline','Reexecutar código','Hot reload','GPU Tracing'],en:['Pause','Frame stepping','Input control','Memory read','Memory write','Save / load','Restart + replay','Cross-process restore','Timeline seek','Code rerun','Hot reload','GPU Tracing']};
 labels.es=['Pausa','Avance por fotogramas','Control de entrada','Lectura de memoria','Escritura de memoria','Guardar / cargar','Reinicio + reproducción','Restaurar en otro proceso','Recorrer la línea de tiempo','Volver a ejecutar código','Hot reload','GPU Tracing'];
 const statuses={pt:{verified:'Provado no Demo Disc',legacy:'Prova em formato antigo: juntou várias execuções, ainda não refeita numa execução só',footage:'Provado, falta o vídeo',supported:'Disponível*',experimental:'Experimental',unsupported:'Não suportado',unverified:'Não verificado'},en:{verified:'Proven on Demo Disc',legacy:'Old-format proof: put together from several runs, not yet redone in one single run',footage:'Proven, footage missing',supported:'Available*',experimental:'Experimental',unsupported:'Not supported',unverified:'Unverified'}};
 statuses.es={verified:'Probado en el Demo Disc',legacy:'Prueba en formato antiguo: unió varias ejecuciones, aún no rehecha en una sola',footage:'Probado, falta el vídeo',supported:'Disponible*',experimental:'Experimental',unsupported:'No compatible',unverified:'Sin verificar'};
 const marks={verified:'',legacy:'',footage:'',supported:'✓',experimental:'~',unsupported:'−',unverified:'?'};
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
 const about={"gpuTracing":{"pt":"<p class=\"lead\">Inspeciona o que a <strong>GPU do console</strong> faz, <strong>passo a passo</strong>, no estilo do RenderDoc.</p><p>Cada comando de desenho de um frame poderia ser visto em ordem, com o estado da GPU naquele instante. <em>Ainda não existe em nenhuma plataforma.</em></p>","en":"<p class=\"lead\">Inspects what the <strong>console GPU</strong> does, <strong>step by step</strong>, RenderDoc-style.</p><p>Each draw command of a frame could be viewed in order, with the GPU state at that moment. <em>It does not exist on any platform yet.</em></p>","es":"<p class=\"lead\">Inspecciona lo que hace la <strong>GPU de la consola</strong>, <strong>paso a paso</strong>, al estilo de RenderDoc.</p><p>Cada comando de dibujo de un fotograma podría verse en orden, con el estado de la GPU en ese instante. <em>Todavía no existe en ninguna plataforma.</em></p>"},"pause": {"pt": "<p class=\"lead\">Congela o jogo <strong>inteiro</strong> num ponto confirmado e o mantém parado até você mandar continuar.</p><p>Não basta o comando responder “ok”. Para aparecer <strong>OK</strong> aqui, a pausa foi <em>executada de verdade no Demo Disc</em>:</p><ul><li>depois da confirmação, <strong>contador de frames, registradores e memória ficam idênticos</strong> em várias observações seguidas;</li><li>no resume, o jogo <strong>volta a avançar</strong>;</li><li>repetido em <em>boot, menu e cena</em>.</li></ul><p><strong>API</strong> quer dizer só que o comando existe no código, <em>sem teste rodado</em>.</p>", "en": "<p class=\"lead\">Freezes the <strong>whole</strong> game at an acknowledged point and keeps it stopped until you tell it to continue.</p><p>The command answering “ok” is not enough. To show <strong>OK</strong> here, pause was <em>actually run on the Demo Disc</em>:</p><ul><li>after the acknowledgement, the <strong>frame counter, registers and memory stay identical</strong> across several observations in a row;</li><li>on resume, the game <strong>makes progress again</strong>;</li><li>repeated at <em>boot, menu and in a scene</em>.</li></ul><p><strong>API</strong> only means the command exists in the code, <em>with no test run</em>.</p>", "es": "<p class=\"lead\">Congela el juego <strong>entero</strong> en un punto confirmado y lo mantiene detenido hasta que le indiques continuar.</p><p>No basta con que el comando responda “ok”. Para mostrar <strong>OK</strong> aquí, la pausa se <em>ejecutó de verdad en el Demo Disc</em>:</p><ul><li>tras la confirmación, <strong>el contador de fotogramas, los registros y la memoria permanecen idénticos</strong> en varias observaciones seguidas;</li><li>al reanudar, el juego <strong>vuelve a avanzar</strong>;</li><li>repetido en <em>arranque, menú y escena</em>.</li></ul><p><strong>API</strong> solo significa que el comando existe en el código, <em>sin prueba ejecutada</em>.</p>"}, "frameStep": {"pt": "<p class=\"lead\">Com o jogo pausado, avança <strong>exatamente</strong> o número de frames pedido e para de novo.</p><p>Serve para inspecionar o jogo <em>quadro a quadro</em>: um passo, olha o estado, outro passo.</p>", "en": "<p class=\"lead\">With the game paused, advances <strong>exactly</strong> the requested number of frames and stops again.</p><p>It lets you inspect the game <em>frame by frame</em>: one step, look at the state, another step.</p>", "es": "<p class=\"lead\">Con el juego en pausa, avanza <strong>exactamente</strong> el número de fotogramas pedido y vuelve a detenerse.</p><p>Sirve para inspeccionar el juego <em>fotograma a fotograma</em>: un paso, miras el estado, otro paso.</p>"}, "saveLoad": {"pt": "<p class=\"lead\">Salva o <strong>estado completo da máquina</strong> e o restaura depois, na mesma sessão.</p><p>Depois de restaurar, o jogo tem de continuar <em>igual</em> ao que continuaria a partir do ponto salvo.</p>", "en": "<p class=\"lead\">Saves the <strong>complete machine state</strong> and restores it later in the same session.</p><p>After restoring, the game has to continue <em>the same way</em> it would have from the saved point.</p>", "es": "<p class=\"lead\">Guarda el <strong>estado completo de la máquina</strong> y lo restaura después, en la misma sesión.</p><p>Tras restaurar, el juego tiene que continuar <em>igual</em> que desde el punto guardado.</p>"}, "restartReplay": {"pt": "<p class=\"lead\"><strong>Reinicia</strong> o emulador e <strong>reproduz</strong> tudo o que foi registrado até chegar de novo ao mesmo estado.</p><p>O que se reproduz são as <em>entradas</em> e as <em>escritas de memória</em> gravadas. É o jeito de voltar a um ponto <em>sem depender de save state</em>.</p>", "en": "<p class=\"lead\"><strong>Restarts</strong> the emulator and <strong>replays</strong> everything that was recorded until it reaches the same state again.</p><p>What gets replayed are the recorded <em>inputs</em> and <em>memory writes</em>. It is the way back to a point <em>without relying on a save state</em>.</p>", "es": "<p class=\"lead\"><strong>Reinicia</strong> el emulador y <strong>reproduce</strong> todo lo registrado hasta llegar de nuevo al mismo estado.</p><p>Lo que se reproduce son las <em>entradas</em> y las <em>escrituras de memoria</em> grabadas. Es la forma de volver a un punto <em>sin depender de un save state</em>.</p>"}, "timelineSeek": {"pt": "<p class=\"lead\">Vai para <strong>qualquer ponto</strong> da execução, para a frente ou <strong>para trás</strong>.</p><p>É o que permite <em>voltar no tempo</em> até o momento em que um problema aparece.</p>", "en": "<p class=\"lead\">Jumps to <strong>any point</strong> of the run, forwards or <strong>backwards</strong>.</p><p>It is what lets you <em>go back in time</em> to the moment a problem shows up.</p>", "es": "<p class=\"lead\">Salta a <strong>cualquier punto</strong> de la ejecución, hacia delante o <strong>hacia atrás</strong>.</p><p>Es lo que permite <em>volver atrás en el tiempo</em> hasta el momento en que aparece un problema.</p>"}, "codeRerun": {"pt": "<p class=\"lead\">Reexecuta a partir de um ponto anterior com o <strong>código do jogo alterado</strong>.</p><p>Você muda o código, volta ao mesmo ponto e vê <em>o que muda no resultado</em>, sem refazer o caminho à mão.</p>", "en": "<p class=\"lead\">Reruns from an earlier point with <strong>changed game code</strong>.</p><p>You change the code, go back to the same point and see <em>what changes in the result</em>, without redoing the path by hand.</p>", "es": "<p class=\"lead\">Vuelve a ejecutar desde un punto anterior con el <strong>código del juego modificado</strong>.</p><p>Cambias el código, vuelves al mismo punto y ves <em>qué cambia en el resultado</em>, sin rehacer el camino a mano.</p>"}};
 const split=document.createElement('div');split.className='table-split';root.before(split);split.append(root);const panel=document.createElement('aside');panel.className='cell-detail';panel.dataset.noTranslate='';panel.setAttribute('aria-live','polite');split.append(panel);let selected=null;
 function stopProof(){}
 /* Shows a clip's timeline.json (tools/proof-timeline.md): marks on a track, the current event, and a clickable list. */
 // Display consecutive one-frame steps together. Keep all source events in timeline.json.
 function displaySteps(events){
  if(events.length<1000)return events;
  const rows=[];
  for(const e of events){
   const last=rows[rows.length-1];
   if(e.type==='step'&&e.frames===1&&e.frameAfter===e.frame+1&&Array.isArray(e.buttons)
      &&Number.isFinite(e.tEnd)&&e.waitedS==null&&e.ok!==false){
    if(last?.stepCount&&last.frameAfter===e.frame&&last.tEnd===e.t
       &&last.buttons.length===e.buttons.length&&last.buttons.every((k,i)=>e.buttons[i]===k)){
     last.stepCount++;
     last.frameAfter=e.frameAfter;
     last.tEnd=e.tEnd;
    }else rows.push({...e,stepCount:1});
   }else rows.push(e);
  }
  return rows;
 }
 function proofTimeline(box,v,tl){
  const L=(document.documentElement.lang||'pt').slice(0,2),tr=(pt,en,es)=>L==='en'?en:L==='es'?es:pt;
  const total=()=>v.duration||(tl.video&&tl.video.durationS)||0,ev=displaySteps(tl.events.filter(e=>e&&typeof e.t==='number').sort((a,b)=>a.t-b.t));
  const clock=x=>{x=Math.max(0,x||0);return Math.floor(x/60)+':'+String(Math.floor(x%60)).padStart(2,'0')+'.'+Math.floor(x*10%10)};
  const num=x=>{const s=(+x).toFixed(1);return L==='en'?s:s.replace('.',',')},btn=e=>(e.buttons||[]).join(' + '),own=e=>tr(e.what,e.whatEn||e.what,e.whatEs||e.what)||'';
  const states={running:['Jogo rodando','Game running','Juego en marcha'],frozen:['Jogo congelado','Game frozen','Juego congelado'],loading:['Carregando','Loading','Cargando'],restarting:['Reiniciando','Restarting','Reiniciando']};
  const label=e=>{const n=e.frames||1;
   if(e.stepCount>1)return tr(`${e.stepCount} passos de 1 quadro`,`${e.stepCount} single-frame steps`,`${e.stepCount} pasos de 1 cuadro`)+(btn(e)?' · '+btn(e):'');
   switch(e.type){
   case'state':return states[e.state]?tr(...states[e.state]):String(e.state||'');
   case'pause':return tr('Pausa','Pause','Pausa');
   case'resume':return tr('Retoma','Resume','Reanuda');
   case'step':return tr(`Avança ${n} quadro${n>1?'s':''}`,`Advance ${n} frame${n>1?'s':''}`,`Avanza ${n} cuadro${n>1?'s':''}`)+(btn(e)?' · '+btn(e):'');
   case'input':return (e.action==='release'?tr('Solta','Release','Suelta'):e.action==='hold'?tr('Segura','Hold','Mantiene'):tr('Aperta','Press','Pulsa'))+' '+btn(e)+(e.frames?tr(` por ${n} quadro${n>1?'s':''}`,` for ${n} frame${n>1?'s':''}`,` durante ${n} cuadro${n>1?'s':''}`):'');
   case'save':return tr('Salva o estado','Save state','Guarda el estado');
   case'load':return tr('Carrega o estado','Load state','Carga el estado');
   case'restart':return tr('Reinicia','Restart','Reinicia');
   case'seek':return tr('Pula para o quadro ','Seek to frame ','Salta al cuadro ')+e.target;
   case'check':return (e.ok===false?'✗ ':'✓ ')+own(e);
   default:return own(e)||String(e.type||'')}};
  const meta=e=>[e.frame!=null?tr('quadro ','frame ','cuadro ')+e.frame+(e.frameAfter!=null&&e.frameAfter!==e.frame?' → '+e.frameAfter:''):'',e.waitedS!=null?tr('esperou ','waited ','esperó ')+num(e.waitedS)+' s':''].filter(Boolean).join(' · ');
  const track=box.querySelector('.proof-track'),now=box.querySelector('.proof-now'),list=box.querySelector('.proof-events'),d=total();
  if(!ev.length||!track||!now||!list)return;
  const pct=x=>d?Math.max(0,Math.min(100,x/d*100)):0;
  track.innerHTML=ev.map(e=>e.type==='state'&&e.tEnd!=null?`<i class="pt-band pt-${esc(String(e.state))}" style="left:${pct(e.t)}%;width:${Math.max(0,pct(e.tEnd)-pct(e.t))}%"></i>`:`<i class="pt-tick pt-${esc(String(e.type))}${e.ok===false?' pt-bad':''}" style="left:${pct(e.t)}%"></i>`).join('');
  const partial=tl.completeness&&tl.completeness!=='full'?`<li class="pe-note">${esc(tl.completeness==='segments'?tr('Desta gravação só ficaram registrados os trechos; os comandos individuais não foram guardados.','Only the stretches of this recording were logged; the individual commands were not kept.','De esta grabación solo quedaron registrados los tramos; los comandos individuales no se guardaron.'):tr('Registro parcial: alguns comandos desta gravação não foram guardados.','Partial log: some commands of this recording were not kept.','Registro parcial: algunos comandos de esta grabación no se guardaron.'))}</li>`:'';
  list.innerHTML=partial+ev.map((e,i)=>`<li><button type="button" data-i="${i}" class="pe pe-${esc(String(e.type))}${e.ok===false?' pe-bad':''}"><span class="pe-t">${clock(e.t)}</span><span class="pe-l">${esc(label(e))}</span><span class="pe-m">${esc(meta(e))}</span></button></li>`).join('');
  track.hidden=now.hidden=list.hidden=false;
  list.onclick=x=>{const b=x.target.closest('button[data-i]');if(b)v.currentTime=Math.min(ev[+b.dataset.i].t+0.001,total()||ev[+b.dataset.i].t)};
  const items=list.querySelectorAll('button[data-i]');let last=-2;
  const tick=()=>{const c=v.currentTime;let i=-1;for(let k=0;k<ev.length&&ev[k].t<=c;k++)i=k;if(i===last)return;if(last>=0)items[last].classList.remove('is-now');last=i;
   if(i<0){now.textContent='';return}const e=ev[i],b=items[i];b.classList.add('is-now');now.textContent=clock(e.t)+'  '+label(e)+(meta(e)?'  ·  '+meta(e):'');
   const host=box.querySelector('.proof-info');if(host){const top=b.offsetTop-host.offsetTop;if(top<host.scrollTop||top+b.offsetHeight>host.scrollTop+host.clientHeight)host.scrollTop=Math.max(0,top-host.clientHeight/3)}};
  for(const e of['timeupdate','seeked','loadedmetadata'])v.addEventListener(e,tick);tick();
 }
 function loadProof(p,k){
  const box=panel.querySelector('.cell-detail-proof');if(!box)return;
  const base=`data/proof/${k}/${p.platform}/`,token={};box._token=token;
  fetch(base+'manifest.json',{cache:'no-store'}).then(r=>{if(!r.ok)throw 0;return r.json()}).then(m=>{
   if(box._token!==token||!box.isConnected)return;
   box.innerHTML=`<div class="proof-player"><video muted loop autoplay playsinline preload="auto"><source src="${esc(base+m.video)}" type='video/mp4; codecs="hvc1"'>${m.videoFallback?`<source src="${esc(base+m.videoFallback)}" type="video/mp4">`:''}</video></div><div class="proof-controls" data-no-translate><button type="button" class="proof-play" aria-label="Play/Pause">❚❚</button><input type="range" class="proof-seek" min="0" max="1000" value="0" step="1" aria-label="Seek"><span class="proof-time">0:00 / 0:00</span></div><div class="proof-track" hidden></div><p class="proof-now" hidden></p><p class="proof-timed" aria-live="polite" hidden></p><div class="proof-info"><ol class="proof-events" hidden></ol><p class="proof-caption">${esc(localized(m,'caption')||'')}</p></div>`;{const v=box.querySelector('video'),pb=box.querySelector('.proof-play'),sk=box.querySelector('.proof-seek'),tm=box.querySelector('.proof-time');const f=x=>{x=Math.max(0,x||0);return Math.floor(x/60)+':'+String(Math.floor(x%60)).padStart(2,'0')+'.'+Math.floor(x*10%10)};let drag=false;const sync=()=>{pb.textContent=v.paused?'▶':'❚❚';if(!drag&&v.duration)sk.value=Math.round(v.currentTime/v.duration*1000);tm.textContent=f(v.currentTime)+' / '+f(v.duration)};pb.onclick=()=>{v.paused?v.play():v.pause()};v.onclick=pb.onclick;sk.oninput=()=>{drag=true;if(v.duration)v.currentTime=sk.value/1000*v.duration};sk.onchange=()=>{drag=false};for(const e of['timeupdate','play','pause','loadedmetadata','seeked'])v.addEventListener(e,sync);sync();fetch(base+'timeline.json',{cache:'no-store'}).then(r=>r.ok?r.json():null).then(tl=>{if(tl&&Array.isArray(tl.events)&&box._token===token&&box.isConnected)proofTimeline(box,v,tl)}).catch(()=>{});
    /* Timed captions (manifest.captions: [{t, tEnd?, pt, en, es}], seconds in clip time): the line whose stretch holds the playhead. */
    if(Array.isArray(m.captions)){const tc=box.querySelector('.proof-timed'),cs=m.captions.filter(c=>c&&typeof c.t==='number').sort((x,y)=>x.t-y.t);let shown=null;
     const pick=()=>{const c=v.currentTime;let hit=null;for(let i=0;i<cs.length;i++){const e=cs[i],end=typeof e.tEnd==='number'?e.tEnd:(cs[i+1]?cs[i+1].t:Infinity);if(e.t<=c&&c<end)hit=e}
      if(hit===shown)return;shown=hit;const L=lang(),text=hit?(L==='en'?hit.en:L==='es'?hit.es:hit.pt)||hit.pt||'':'';tc.textContent=text;tc.hidden=!text};
     if(tc&&cs.length){for(const e of['timeupdate','seeked','loadedmetadata'])v.addEventListener(e,pick);pick()}}}
  }).catch(()=>{if(box._token!==token||!box.isConnected)return;box.innerHTML=`<p class="cell-detail-empty">${t('Ainda não há vídeo de prova gravado para esta célula.','No proof video has been recorded for this cell yet.')}</p>`;});
 }
 function renderPanel(){
  stopProof();
  if(!selected){panel.innerHTML=`<section class="cell-detail-platform"><p class="cell-detail-empty">${t('Clique em uma célula da tabela para ver por que a plataforma tem esse status, a prova em vídeo e o que a coluna significa.','Click a table cell to see why the platform has that status, the video proof and what the column means.')}</p></section><section class="cell-detail-proof"></section><section class="cell-detail-column"></section>`;return;}
  const {p,k}=selected,c=p.capabilities[k],platform=window.HELWORKS_CATALOG.find(x=>x.id===p.platform)?.name||p.platform,what=about[k]?.[lang()]||'';
  panel.innerHTML=`<section class="cell-detail-platform"><div class="cd-col"><p class="cell-detail-kicker">${esc(platform)} · ${label(k)}</p><h2 class="cell-detail-title">${esc(platform)}</h2>${c.status==='verified'?'':`<p class="cell-detail-status">${badge(c)}</p>`}<p class="cell-detail-scope">${esc(localized(c,'scope'))}</p></div><div class="cd-col"><h3>Harness</h3><p class="cell-detail-harness">${esc(localized(p,'harness'))}</p><p class="cell-detail-env">${esc(localized(p,'environment'))}</p><h3>${t('Fonte','Source')}</h3><code class="harness-source">${esc(sourceText(c.source))}</code></div></section><section class="cell-detail-proof"></section><section class="cell-detail-column"><p class="cell-detail-kicker">${t('Coluna','Column')}</p><h2 class="cell-detail-title">${label(k)}</h2><div class="cell-detail-about">${what}</div></section>`;
  loadProof(p,k);
 }
 function show(p,k){selected={p,k};renderPanel();for(const b of root.querySelectorAll('.harness-table-flag[aria-pressed]'))b.removeAttribute('aria-pressed');const b=root.querySelector(`.platform-row[data-platform="${p.platform}"] .harness-cell[data-feature="${k}"] button`);if(b)b.setAttribute('aria-pressed','true');}
 renderPanel();
 function open(p,feature){active={p,feature};fillDialog(p,feature);dialog.showModal();if(feature)dialog.querySelector(`[data-feature="${feature}"]`).scrollIntoView({block:'nearest'});}
 dialog.addEventListener('close',()=>{active=null});
 const shortStatus={pt:{verified:'OK',legacy:'ANTIGA',footage:'MISSING FOOTAGE',supported:'API',experimental:'Exp.',unsupported:'Não',unverified:'?'},en:{verified:'OK',legacy:'OLD',footage:'MISSING FOOTAGE',supported:'API',experimental:'Exp.',unsupported:'No',unverified:'?'}};
 shortStatus.es={verified:'OK',legacy:'ANTIGUA',footage:'MISSING FOOTAGE',supported:'API',experimental:'Exp.',unsupported:'No',unverified:'?'};
 function updateCoverage(){
  const platforms=window.HELWORKS_CATALOG.map(p=>data.platforms.find(h=>h.platform===p.id));
  for(const node of root.querySelectorAll('[data-harness-coverage]')){
   const fields=node.dataset.harnessCoverage==='all'?keys:[node.dataset.harnessCoverage];
   const total=platforms.length*fields.length;
   const available=platforms.reduce((n,p)=>n+fields.filter(k=>['supported','verified','footage','legacy'].includes(p?.capabilities[k]?.status)).length,0);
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
    cell.querySelector('button').onclick=()=>show(p,k);if(selected&&selected.p.platform===p.platform&&selected.k===k)cell.querySelector('button').setAttribute('aria-pressed','true');
   }
   const all=row.querySelector('.harness-all');if(all){all.innerHTML=`<button class="harness-table-more" aria-label="${esc(t('Todos os 11 recursos','All 11 capabilities')+' · '+localized(p,'harness'))}">${t('11 recursos','11 capabilities')}</button>`;all.querySelector('button').onclick=()=>open(p);}
  }
 }
 new MutationObserver(update).observe(root,{childList:true,subtree:true});
 new MutationObserver(()=>{update();renderPanel();if(active){const opened=[...dialog.querySelectorAll('details[open]')].map(x=>x.dataset.feature);fillDialog(active.p,active.feature);for(const el of dialog.querySelectorAll('details'))el.open=opened.includes(el.dataset.feature);}}).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
 fetch('data/harnesses.json?v='+Date.now()+'').then(r=>{if(!r.ok)throw Error(r.status);return r.json()}).then(d=>{data=d;update();const t=new Date(d.updatedAt),h=document.querySelector('header .brand');if(h&&!isNaN(t)){let u=h.querySelector('.brand-updated');if(!u){u=document.createElement('span');u.className='brand-label brand-updated';u.dataset.noTranslate='';h.append(u);}const z=n=>String(n).padStart(2,'0');const show=()=>{const lang=document.documentElement.lang||'pt-BR',m=Math.round((t-Date.now())/60000),a=Math.abs(m);let rel='';try{const f=new Intl.RelativeTimeFormat(lang,{numeric:'auto'});rel=a<60?f.format(m,'minute'):a<1440?f.format(Math.round(m/60),'hour'):f.format(Math.round(m/1440),'day');}catch(e){}u.textContent='· '+z(t.getDate())+'/'+z(t.getMonth()+1)+'/'+t.getFullYear()+' '+z(t.getHours())+':'+z(t.getMinutes())+(rel?' · '+rel:'');};show();if(!u.dataset.timer){u.dataset.timer='1';setInterval(show,30000);new MutationObserver(show).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});}u.title=t.toISOString();}}).catch(()=>{errorNotice=document.createElement('p');errorNotice.className='harness-load-error';errorNotice.dataset.noTranslate='';errorNotice.setAttribute('role','status');root.before(errorNotice);update();});
})();
