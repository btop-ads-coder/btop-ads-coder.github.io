
(function(){
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var doors = Array.prototype.slice.call(document.querySelectorAll('.door'));
  doors.forEach(function(door){
    var btn = door.querySelector('.door-btn');
    var panel = door.querySelector('.door-panel');
    btn.addEventListener('click', function(){
      var open = btn.getAttribute('aria-expanded') === 'true';
      doors.forEach(function(d){
        d.classList.remove('is-open');
        d.querySelector('.door-btn').setAttribute('aria-expanded','false');
        d.querySelector('.door-panel').hidden = true;
        var v = d.querySelector('video'); if (v) v.pause();
      });
      if(!open){
        door.classList.add('is-open');
        btn.setAttribute('aria-expanded','true');
        panel.hidden = false;
      }
      var anyOpen = doors.some(function(d){ return d.classList.contains('is-open'); });
      document.body.classList.toggle('door-open', anyOpen);
    });
  });
  document.querySelectorAll('.door-type').forEach(function(el, idx){
    var p = el.getAttribute('data-problem'), s = el.getAttribute('data-solution');
    var out = el.querySelector('.tw-out');
    if(reduce){ out.innerHTML = '<span class="tw-problem"></span><br><span class="tw-solution"></span>'; out.children[0].textContent = p; out.children[2].textContent = s; return; }
    var caret = document.createElement('span'); caret.className='caret'; caret.setAttribute('aria-hidden','true');
    var span = document.createElement('span');
    out.appendChild(span); out.appendChild(caret);
    var steps = [{t:p,c:'tw-problem'},{t:s,c:'tw-solution'}];
    var si = 0, ci = 0, mode = 'type';
    function chars(t){ return Array.from(t); }
    function tick(){
      var cur = steps[si], arr = chars(cur.t);
      span.className = cur.c;
      if(mode==='type'){
        ci++; span.textContent = arr.slice(0,ci).join('');
        if(ci>=arr.length){ mode='hold'; return setTimeout(tick, 2200); }
        return setTimeout(tick, 55);
      }
      if(mode==='hold'){ mode='erase'; return tick(); }
      if(mode==='erase'){
        ci--; span.textContent = arr.slice(0,Math.max(ci,0)).join('');
        if(ci<=0){ si=(si+1)%steps.length; mode='type'; return setTimeout(tick, 350); }
        return setTimeout(tick, 25);
      }
    }
    setTimeout(tick, 400 + idx*500);
  });
})();
