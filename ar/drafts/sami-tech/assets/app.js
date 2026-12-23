
(function(){
 var L=document.documentElement.lang==='ar'?{req:'ميزة طلب الشراء تجريبية في المسودة  -  سيتم ربطها بواتساب لاحقًا.',cmp:'منتج في المقارنة',cmpbtn:'قارن الآن',cmpnote:'المقارنة تجريبية في المسودة.'}:{req:'Purchase request is a draft placeholder  -  it will be linked to WhatsApp later.',cmp:'in compare',cmpbtn:'Compare now',cmpnote:'Compare is a draft placeholder.'};
 var toast=document.getElementById('toast');
 function say(t){toast.textContent=t;toast.classList.add('on');clearTimeout(say.t);say.t=setTimeout(function(){toast.classList.remove('on')},3200)}
 document.addEventListener('click',function(e){
  var b=e.target.closest('[data-act]'); if(!b)return;
  if(b.dataset.act==='cmp'){e.preventDefault();var on=b.getAttribute('aria-pressed')==='true';b.setAttribute('aria-pressed',on?'false':'true');
   var n=document.querySelectorAll('[data-act=cmp][aria-pressed=true]').length;var bar=document.getElementById('cmpbar');bar.classList.toggle('on',n>0);document.getElementById('cmpn').textContent=n+' '+L.cmp}
  if(b.dataset.act==='cmpnow'){e.preventDefault();say(L.cmpnote)}
  if(b.dataset.act==='filt'){document.querySelector('.filters').classList.toggle('open')}
 });
 var sf=document.getElementById('sf');
 if(sf)sf.addEventListener('submit',function(e){var q=sf.q.value.trim(); if(document.getElementById('plist')){e.preventDefault();filter(q)} });
 var qs=new URLSearchParams(location.search).get('q'); 
 var pl=document.getElementById('plist');
 function filter(q){q=(q||'').toLowerCase(); if(sf)sf.q.value=q; apply(q)}
 function apply(q){
  if(!pl)return; q=(q===undefined?(sf?sf.q.value.toLowerCase().trim():''):q);
  var brands=[].map.call(document.querySelectorAll('[name=brand]:checked'),function(x){return x.value});var types=[].map.call(document.querySelectorAll('[name=type]:checked'),function(x){return x.value});
  var lo=parseFloat((document.getElementById('pmin')||{}).value)||0, hi=parseFloat((document.getElementById('pmax')||{}).value)||1e9;
  var promo=(document.getElementById('promo')||{}).checked; var shown=0;
  [].forEach.call(pl.children,function(c){
   var p=parseFloat(c.dataset.price)||0, ok=true;
   if(q&&c.dataset.s.indexOf(q)<0)ok=false;
   if(types.length&&types.indexOf(c.dataset.type)<0)ok=false;
   if(brands.length&&brands.indexOf(c.dataset.brand)<0)ok=false;
   if(c.dataset.price!==''&&(p<lo||p>hi))ok=false;
   if(promo&&c.dataset.promo!=='1')ok=false;
   c.style.display=ok?'':'none'; if(ok)shown++;
  });
  var cnt=document.getElementById('shown'); if(cnt)cnt.textContent=shown;
  var em=document.getElementById('empty'); if(em)em.style.display=shown?'none':'block';
 }
 document.querySelectorAll('.filters input').forEach(function(i){i.addEventListener('input',function(){apply()})});
 var so=document.getElementById('sort');
 if(so)so.addEventListener('change',function(){
  var k=so.value,items=[].slice.call(pl.children);
  items.sort(function(a,b){var x=parseFloat(a.dataset.price)||0,y=parseFloat(b.dataset.price)||0; if(k==='lo')return x-y; if(k==='hi')return y-x; return (+a.dataset.i)-(+b.dataset.i)});
  items.forEach(function(i){pl.appendChild(i)});
 });
 var up=new URLSearchParams(location.search);
 ['brand','type'].forEach(function(k){var v=up.get(k);if(v)document.querySelectorAll('[name='+k+']').forEach(function(x){x.checked=x.value===v})});
 if(pl){if(qs)filter(qs);else apply()}
 var th=document.querySelectorAll('.thumb'),main=document.getElementById('mainimg');
 th.forEach(function(t){t.addEventListener('click',function(){main.src=t.dataset.src;th.forEach(function(x){x.setAttribute('aria-current',x===t?'true':'false')})})});
})();

(function(){
 var ar=document.documentElement.lang==='ar',ql=ar?'الكمية':'Quantity';
 document.addEventListener('click',function(e){
  var b=e.target.closest('[data-act=qminus],[data-act=qplus]'); if(!b)return;
  e.preventDefault();
  var q=b.closest('.qty'),v=q.querySelector('.qv'),n=parseInt(q.dataset.qty,10)||1;
  n=Math.max(1,Math.min(99,n+(b.dataset.act==='qplus'?1:-1)));
  q.dataset.qty=n;v.textContent=n;
  var a=q.parentNode.querySelector('a.btn-buy[href*="wa.me"]');
  if(a){if(!a.dataset.base)a.dataset.base=a.getAttribute('href');
   a.setAttribute('href',a.dataset.base+encodeURIComponent('\n'+ql+': '+n));}
 });
})();

(function(){
 var touch=window.matchMedia('(hover: none)');
 var ar=document.documentElement.lang==='ar';
 var box=document.createElement('div');box.className='zlb';box.setAttribute('role','dialog');box.setAttribute('aria-modal','true');
 box.innerHTML='<button type="button" class="zx" aria-label="'+(ar?'إغلاق':'Close')+'">&times;</button><img alt="">';
 document.body.appendChild(box);
 var bi=box.querySelector('img');
 function open(img){bi.src=img.currentSrc||img.src;bi.alt=img.alt||'';box.classList.add('on');document.body.style.overflow='hidden'}
 function close(){box.classList.remove('on');document.body.style.overflow='';bi.removeAttribute('src')}
 box.addEventListener('click',function(e){e.preventDefault();e.stopPropagation();close()});
 document.addEventListener('keydown',function(e){if(e.key==='Escape'&&box.classList.contains('on'))close()});
 document.addEventListener('click',function(e){
  if(!touch.matches)return;
  var m=e.target.closest('.card .media,.stage'); if(!m)return;
  var img=m.querySelector('img'); if(!img)return;
  e.preventDefault();e.stopPropagation();open(img);
 },true);
})();
