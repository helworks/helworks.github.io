(()=>{'use strict';
 const root=document.querySelector('#platform-list');if(!root)return;
 let data=null,errorNotice=null;const en=()=>document.documentElement.lang==='en';
 function update(){if(!data){if(errorNotice){const message=en()?'Capture catalog unavailable. Reload to retry.':'Catálogo de capturas indisponível. Recarregue para tentar novamente.';if(errorNotice.textContent!==message)errorNotice.textContent=message;const unavailable=en()?'Unavailable':'Indisponível';for(const cell of root.querySelectorAll('.capture-cell'))if(cell.textContent!==unavailable)cell.textContent=unavailable;}return;}const english=en();
  for(const row of root.querySelectorAll('.platform-row')){
   const id=row.dataset.platform,cell=row.querySelector('.capture-cell');if(!id||!cell)continue;
   const items=data.captures.filter(c=>c.platform===id);
   const label=items.length?(english?`${items.length} images`:`${items.length} imagens`):(english?'View status':'Ver situação');
   if(cell.dataset.locale===String(english))continue;cell.dataset.locale=String(english);
   cell.replaceChildren();const link=document.createElement('a');link.className='table-capture-link';link.href='captures.html?platform='+encodeURIComponent(id);link.textContent=label;cell.append(link);
  }
  const sum=document.querySelector('#capture-summary');if(sum){const n=data.captures.length,p=new Set(data.captures.map(c=>c.platform)).size;const title=english?'Demo Disc captures':'Capturas do Demo Disc',description=english?`${n} images across ${p} platforms. Each image includes its source and limitations.`:`${n} imagens em ${p} plataformas. Cada imagem inclui origem e limitações.`;if(sum.querySelector('h2').textContent!==title)sum.querySelector('h2').textContent=title;if(sum.querySelector('p').textContent!==description)sum.querySelector('p').textContent=description;const linkText=english?'Open gallery ↗':'Abrir galeria ↗';if(sum.querySelector('a').textContent!==linkText)sum.querySelector('a').textContent=linkText;}
 }
 new MutationObserver(update).observe(root,{childList:true,subtree:true});new MutationObserver(update).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
 fetch('data/captures.json').then(r=>{if(!r.ok)throw Error(r.status);return r.json()}).then(d=>{data=d;const summary=document.createElement('section');summary.id='capture-summary';summary.className='capture-summary';summary.dataset.noTranslate='';summary.innerHTML='<div><h2></h2><p></p></div><a class="primary" href="captures.html"></a>';document.querySelector('#platforms').before(summary);update();}).catch(()=>{errorNotice=document.createElement('p');errorNotice.className='capture-load-error';errorNotice.dataset.noTranslate='';errorNotice.setAttribute('role','status');root.before(errorNotice);update();});
})();
