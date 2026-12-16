'use strict';
(() => {
  const $ = id => document.getElementById(id);
  const esc = text => String(text ?? '').replace(/[&<>"']/g, c => ({
    '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'
  })[c]);
  const fold = text => text.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
  const groups = {
    controles:['Controles e execução',['pause','frameStep','saveLoad','restartReplay','timelineSeek','input']],
    codigo:['Memória e código',['memoryRead','memoryWrite','crossProcessRestore','codeRerun','hotReload','gpuTracing']],
    hardware:['Hardware e mídia',['media','cpu','gpu','ram','read','write','capacity']]
  };
  const names = {
    pause:'Pausa',frameStep:'Frames',saveLoad:'Save / load',restartReplay:'Replay',timelineSeek:'Timeline',input:'Entradas',
    memoryRead:'Ler memória',memoryWrite:'Gravar memória',crossProcessRestore:'Outro processo',
    codeRerun:'Código',hotReload:'Hot reload',gpuTracing:'GPU tracing',
    media:'Formato',cpu:'CPU',gpu:'Clock da GPU',ram:'RAM',read:'Leitura',write:'Escrita',capacity:'Expansão'
  };
  const compact = {
    saveLoad:'Save',input:'Input',memoryRead:'Ler',memoryWrite:'Gravar',
    crossProcessRestore:'Rest.',hotReload:'Reload',gpuTracing:'GPU'
  };
  const states = {
    verified:['✓','Prova aprovada'],supported:['◆','API disponível'],experimental:['◐','Experimental'],
    legacy:['◷','Prova anterior'],unsupported:['×','Sem suporte'],unverified:['–','Não verificado']
  };
  const status = f => f.status === 'aprovado' ? 'verified' :
    f.rawStatus === 'verified' ? 'unverified' : Object.hasOwn(states,f.rawStatus) ? f.rawStatus : 'unverified';
  const symbol = key => '<span class="mark '+key+'" aria-hidden="true">'+states[key][0]+'</span>';
  const icon = p => {
    const url = window.HELWORKS_PLATFORM_LOGOS[p.id];
    return url ? '<span class="logo" style="--icon:url('+esc(url)+')" aria-hidden="true"></span>' : '';
  };
  const options = entries => entries.map(([value,text]) =>
    '<option value="'+esc(value)+'">'+esc(text)+'</option>').join('');
  const pLink = (p, feature='') => '#'+p.id+(feature ? '/'+feature : '');
  const allFeatures = [...groups.controles[1],...groups.codigo[1]];
  let platforms = [], view = 'controles', sort = null;

  function chooseView(key) {
    view = key;
    sort = null;
    for (const button of $('views').children) button.setAttribute('aria-pressed',button.dataset.key===view);
    const hardware = view === 'hardware';
    $('feature').innerHTML = options([['','Todos os recursos'],...groups[view][1].map(id=>[id,names[id]])]);
    $('state').innerHTML = options(hardware ? [['','Todos os perfis'],['yes','Com ajuste'],['no','Sem registro']] :
      [['','Todos os estados'],...Object.entries(states).map(([key,info])=>[key,info[1]])]);
    $('legend').innerHTML = hardware ?
      '<p>Ajustes experimentais fora da pontuação. Um traço indica que não há ajuste documentado. Abra a ficha para ver os limites.</p>' :
      Object.keys(states).map(key=>'<span>'+symbol(key)+states[key][1]+'</span>').join('');
    draw();
  }

  function matches(p) {
    const text = fold($('search').value.trim());
    if (text && !p.index.includes(text)) return false;
    if ($('family').value && p.family !== $('family').value) return false;
    const key = $('feature').value, filter = $('state').value;
    if (view === 'hardware') {
      const active = Boolean(p.profile[key || 'settings']);
      return filter ? active === (filter === 'yes') : !key || active;
    }
    if (filter) return (key ? [key] : groups[view][1]).some(id => status(p.featuresById[id]) === filter);
    return !key || ['verified','supported','experimental','legacy'].includes(status(p.featuresById[key]));
  }

  function compare(a,b) {
    if (!sort) return 0;
    const id = sort.id;
    if (id === 'name') return sort.direction * a.name.localeCompare(b.name,'pt-BR');
    if (view === 'hardware') {
      const rank = p => p.profile[id] || '￿';
      return sort.direction * rank(a).localeCompare(rank(b),'pt-BR',{numeric:true});
    }
    const rank = p => Object.keys(states).indexOf(status(p.featuresById[id]));
    return sort.direction * (rank(a)-rank(b));
  }

  function cell(p,id) {
    const focus = id === $('feature').value ? ' class="selected"' : '';
    if (view === 'hardware') return '<td'+focus+' data-label="'+names[id]+'"' + (p.profile[id] ? '' : ' data-empty') + '>'+(p.profile[id] ?
      '<a href="'+pLink(p,'hardware')+'">'+esc(p.profile[id])+'</a>' : '<span class="missing">–</span>')+'</td>';
    const f = p.featuresById[id], key = status(f);
    const label = esc(p.name+' · '+f.name+' · '+states[key][1]);
    return '<td'+focus+'><a class="cell" href="'+pLink(p,id)+'" title="'+label+'" aria-label="'+label+'">'+symbol(key)+'</a></td>';
  }

  function draw() {
    const visible = platforms.filter(matches).sort(compare);
    const ids = groups[view][1], hardware = view==='hardware';
    $('count').textContent = visible.length+' de '+platforms.length+' plataformas';
    $('empty').hidden = visible.length > 0;
    $('matrix').hidden = !visible.length;
    $('reset').hidden = ![$('search'),$('family'),$('feature'),$('state')].some(x=>x.value) && !sort;
    const heads = ['name',...ids].map(id=>{
      const active = sort?.id === id;
      const label = id === 'name' ? 'Plataforma' : names[id];
      const arrow = active ? (sort.direction===1?' ↑':' ↓') : '';
      const title = compact[id] ? '<span class="long">'+label+'</span><span class="short">'+compact[id]+'</span>' : label;
      return '<th scope="col"'+(active?' aria-sort="'+(sort.direction===1?'ascending':'descending')+'"':'')+
        '><button data-sort="'+id+'" aria-label="Ordenar por '+label+'" title="Ordenar por '+label+'">'+title+arrow+'</button></th>';
    }).join('');
    $('matrix').innerHTML = '<table class="'+(hardware?'hardware':'common')+'"><caption class="sr">'+groups[view][0]+
      '</caption><thead><tr>'+heads+(hardware?'':'<th scope="col"><a href="#hardware">Ajustes específicos ↗</a></th>')+
      '</tr></thead><tbody>'+visible.map(p=>'<tr><th scope="row"><a href="'+pLink(p,hardware?'hardware':'')+'">'+
      icon(p)+esc(p.name)+'</a></th>'+ids.map(id=>cell(p,id)).join('')+
      (hardware?'':'<td class="custom">'+(p.profile.label?'<a href="'+pLink(p,'hardware')+'">'+esc(p.profile.label)+' →</a>':
        '<span>'+esc(p.profile.media)+'</span>')+'</td>')+'</tr>').join('')+'</tbody></table>';
  }

  function proofLinks(f) {
    if (!f.proof) return '';
    const data=f.proof;
    const links=[[f.proofUrl,'Ver gravação'],[data.receiptUrl,'Recibo'],[data.manifestUrl,'Manifesto'],[data.timelineUrl,'Eventos']];
    const count=Number.isInteger(data.total) && Number.isInteger(data.passed) ? data.passed+' de '+data.total+' verificações' : '';
    return '<div class="proof">'+esc(count)+links.filter(([url])=>url).map(([url,label])=>
      '<a href="'+esc(url)+'" target="_blank" rel="noopener">'+label+' ↗</a>').join('')+'</div>';
  }

  function row(f,open) {
    const key=status(f);
    return '<details id="row-'+f.id+'"'+(open?' open':'')+'><summary>'+symbol(key)+'<b>'+esc(f.name)+
      '</b><span class="state">'+states[key][1]+'</span></summary><div class="scope"><p>'+
      esc(f.scope || 'Ainda não há descrição pública deste recurso.')+'</p>'+
      (key==='legacy'?'<p>Registro anterior ao critério atual de execução única.</p>':'')+
      proofLinks(f)+'</div></details>';
  }

  function show(p,target) {
    const cfg=p.profile;
    const pairs=[['Demo Disc',p.support],['Harness',p.backend],['Formato',cfg.media]];
    const list=items=>'<dl>'+items.map(([k,v])=>'<dt>'+esc(k)+'</dt><dd>'+esc(v)+'</dd>').join('')+'</dl>';
    const custom='<section class="custom-detail" id="row-hardware"><h2>Hardware e mídia</h2>'+
      (cfg.settings?list(cfg.settings)+'<p class="note"><strong>Teste experimental.</strong> '+esc(cfg.evidence)+'</p>':
        '<p>Sem ajustes experimentais documentados para esta plataforma. O formato de entrega é '+esc(cfg.media)+'.</p>')+'</section>';
    const shared=['controles','codigo'].map(key=>'<section><h2>'+groups[key][0]+'</h2>'+
      groups[key][1].map(id=>row(p.featuresById[id],target===id)).join('')+'</section>').join('');
    const title=p.name+' · Wiki Helworks';
    document.title=title;
    $('detail').innerHTML='<div class="back"><a href="#'+view+'">← Todas as plataformas</a><select id="jump" aria-label="Abrir outra plataforma">'+
      options(platforms.map(x=>[x.id,x.name]))+'</select></div>'+
      '<div class="title">'+icon(p)+'<h1>'+esc(p.name)+'</h1></div><div class="columns"><aside>'+
      list(pairs)+'<p>'+esc(p.environment)+'</p><button id="copy">Copiar link da ficha</button></aside>'+
      '<div>'+(cfg.settings||target==='hardware'?custom+shared:shared+custom)+
      '<details class="notes"><summary>Notas da plataforma</summary><div class="scope"><p>'+esc(p.demo?.summary)+'</p><p>'+
      esc(p.notes)+'</p></div></details></div></div>';
    $('jump').value=p.id;
    $('jump').onchange=()=>{location.hash=pLink(platforms.find(x=>x.id===$('jump').value),target)};
    $('copy').onclick=async()=>{
      try { await navigator.clipboard.writeText(location.href); $('copy').textContent='Link copiado'; }
      catch { $('copy').textContent='Copie o endereço do navegador'; }
    };
    if (allFeatures.includes(target)) {
      const el=$('row-'+target);
      el.scrollIntoView({block:'center'});
      el.querySelector('summary').focus({preventScroll:true});
    }
  }

  function route() {
    const [id,target='']=location.hash.slice(1).split('/');
    const p=platforms.find(x=>x.id===id);
    $('overview').hidden=Boolean(p);
    $('detail').hidden=!p;
    window.scrollTo(0,0);
    if (p) show(p,target);
    else {
      document.title='Wiki das plataformas · Helworks';
      const key=Object.hasOwn(groups,id)?id:'controles';
      if (view!==key || !$('feature').options.length) chooseView(key);
    }
  }

  function theme(dark) {
    document.documentElement.dataset.theme=dark?'dark':'light';
    $('theme').setAttribute('aria-pressed',dark);
  }
  try { theme((localStorage.getItem('helworks-demo-theme') || (matchMedia('(prefers-color-scheme:dark)').matches?'dark':'light'))==='dark'); } catch {}
  $('theme').onclick=()=>{
    theme(document.documentElement.dataset.theme!=='dark');
    try {localStorage.setItem('helworks-demo-theme',document.documentElement.dataset.theme)} catch {}
  };

  async function load() {
    try {
      platforms=await window.HelworksWikiData.load();
      for(const p of platforms) {
        p.profile=window.HelworksWikiProfiles(p.id);
        p.index=fold([p.id,p.name,p.family,p.backend,p.profile.media,p.profile.label,p.profile.read,p.profile.cpu,p.profile.gpu,p.profile.ram].join(' '));
      }
      $('family').innerHTML+=options([...new Set(platforms.map(p=>p.family))].map(k=>[k,k]));
      $('views').innerHTML=Object.entries(groups).map(([key,[title]])=>'<button data-key="'+key+'">'+title+'</button>').join('');
      $('views').onclick=e=>{if(e.target.dataset.key)location.hash=e.target.dataset.key};
      $('matrix').onclick=e=>{
        const id=e.target.closest('[data-sort]')?.dataset.sort;
        if(id) {
          sort={id,direction:sort?.id===id?-sort.direction:1};
          draw();
          $('matrix').querySelector('[data-sort="'+id+'"]').focus({preventScroll:true});
        }
      };
      $('reset').onclick=()=>{
        for(const id of ['family','feature','state','search']) $(id).value='';
        sort=null;draw();$('search').focus();
      };
      for(const id of ['family','feature','state','search']) $(id).addEventListener('input',draw);
      window.addEventListener('hashchange',route);
      route();
      $('status').hidden=true;
    } catch (error) {
      console.error(error);
      $('status').innerHTML='Não foi possível carregar a wiki. <button onclick="location.reload()">Tentar de novo</button>';
    }
  }
  load();
})();
