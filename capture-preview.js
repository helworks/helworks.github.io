(()=>{'use strict';
 const root=document.querySelector('#platform-list');if(!root)return;
 let data=null,errorNotice=null;const lang=()=>['en','es'].includes(document.documentElement.lang)?document.documentElement.lang:'pt';const t=(pt,en,es)=>({pt,en,es}[lang()]);
 function update(){if(!data){if(errorNotice){const message=t('Catálogo de capturas indisponível. Recarregue para tentar novamente.','Capture catalog unavailable. Reload to retry.','Catálogo de capturas no disponible. Recarga la página para volver a intentarlo.');if(errorNotice.textContent!==message)errorNotice.textContent=message;const unavailable=t('Indisponível','Unavailable','No disponible');for(const cell of root.querySelectorAll('.capture-cell'))if(cell.textContent!==unavailable)cell.textContent=unavailable;}return;}const locale=lang();
  for(const row of root.querySelectorAll('.platform-row')){
   const id=row.dataset.platform,cell=row.querySelector('.capture-cell');if(!id||!cell)continue;
   const items=data.captures.filter(c=>c.platform===id);
   const label=items.length?t(`${items.length} imagens`,`${items.length} images`,`${items.length} imágenes`):t('Ver situação','View status','Ver estado');
   if(cell.dataset.locale===locale)continue;cell.dataset.locale=locale;
   cell.replaceChildren();const link=document.createElement('a');link.className='table-capture-link';link.href='captures.html?platform='+encodeURIComponent(id);link.textContent=label;cell.append(link);
  }
  const sum=document.querySelector('#capture-summary');if(sum){const n=data.captures.length,p=new Set(data.captures.map(c=>c.platform)).size;const title=t('Capturas do Demo Disc','Demo Disc captures','Capturas del Demo Disc'),description=t(`${n} imagens em ${p} plataformas. Cada imagem inclui origem e limitações.`,`${n} images across ${p} platforms. Each image includes its source and limitations.`,`${n} imágenes en ${p} plataformas. Cada imagen incluye su origen y sus limitaciones.`);if(sum.querySelector('h2').textContent!==title)sum.querySelector('h2').textContent=title;if(sum.querySelector('p').textContent!==description)sum.querySelector('p').textContent=description;const linkText=t('Abrir galeria ↗','Open gallery ↗','Abrir galería ↗');if(sum.querySelector('a').textContent!==linkText)sum.querySelector('a').textContent=linkText;}
 }
 new MutationObserver(update).observe(root,{childList:true,subtree:true});new MutationObserver(update).observe(document.documentElement,{attributes:true,attributeFilter:['lang']});
 fetch('data/captures.json').then(r=>{if(!r.ok)throw Error(r.status);return r.json()}).then(d=>{data=d;const summary=document.createElement('section');summary.id='capture-summary';summary.className='capture-summary';summary.dataset.noTranslate='';summary.innerHTML='<div><h2></h2><p></p></div><a class="primary" href="captures.html"></a>';document.querySelector('#platforms').before(summary);update();}).catch(()=>{errorNotice=document.createElement('p');errorNotice.className='capture-load-error';errorNotice.dataset.noTranslate='';errorNotice.setAttribute('role','status');root.before(errorNotice);update();});
})();
