/* B.Top welcome page: hover/tap menus, questionnaire -> WhatsApp message. No dependencies. */
(function () {
  'use strict';
  var WA = '201096600559';
  var items = Array.prototype.slice.call(document.querySelectorAll('[data-menu]'));
  var canHover = window.matchMedia('(hover: hover) and (min-width: 901px)');
  var timer = null;

  function setOpen(item, open) {
    item.classList.toggle('is-open', open);
    item.querySelector('.w-btn').setAttribute('aria-expanded', open ? 'true' : 'false');
    if (!open) item.removeAttribute('data-pinned');
  }
  function closeAll(except) { items.forEach(function (i) { if (i !== except) setOpen(i, false); }); }

  items.forEach(function (item) {
    var btn = item.querySelector('.w-btn');
    item.addEventListener('mouseenter', function () {
      if (!canHover.matches) return;
      clearTimeout(timer); closeAll(item); setOpen(item, true);
    });
    item.addEventListener('mouseleave', function () {
      if (!canHover.matches || item.hasAttribute('data-pinned')) return;
      timer = setTimeout(function () { setOpen(item, false); }, 180);
    });
    btn.addEventListener('click', function () {
      var open = item.classList.contains('is-open');
      if (open && (item.hasAttribute('data-pinned') || !canHover.matches)) { setOpen(item, false); return; }
      closeAll(item); setOpen(item, true); item.setAttribute('data-pinned', '');
    });
    item.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && item.classList.contains('is-open')) { setOpen(item, false); btn.focus(); }
    });
    item.addEventListener('focusout', function (e) {
      if (!item.contains(e.relatedTarget) && e.relatedTarget) setOpen(item, false);
    });
  });
  document.addEventListener('click', function (e) {
    if (!e.target.closest('[data-menu]') && !e.target.closest('dialog')) closeAll();
  });

  /* Dialogs */
  function openDialog(id) {
    var d = document.getElementById(id); if (!d) return;
    document.querySelectorAll('dialog[open]').forEach(function (o) { if (o !== d) o.close(); });
    if (typeof d.showModal === 'function') d.showModal(); else d.setAttribute('open', '');
    if (id === 'quiz') quiz.go(0);
  }
  document.querySelectorAll('[data-open]').forEach(function (b) {
    b.addEventListener('click', function () { closeAll(); openDialog(b.getAttribute('data-open')); });
  });
  document.querySelectorAll('dialog').forEach(function (d) {
    d.querySelectorAll('[data-close]').forEach(function (b) { b.addEventListener('click', function () { d.close(); }); });
    d.addEventListener('click', function (e) { if (e.target === d) d.close(); });
  });

  /* Questionnaire */
  var form = document.querySelector('.quiz');
  var steps = Array.prototype.slice.call(form.querySelectorAll('.q-step'));
  var prev = form.querySelector('[data-prev]'), next = form.querySelector('[data-next]');
  var bar = form.querySelector('.q-progress span'), count = form.querySelector('.q-count');
  var msg = form.querySelector('textarea[name="msg"]'), wa = form.querySelector('[data-out="wa"]');
  var pkgOut = form.querySelector('[data-out="pkg"]');
  var cur = 0, total = steps.length - 1, err = null;

  function val(name) { var c = form.querySelector('input[name="' + name + '"]:checked'); return c ? c.value : ''; }
  function vals(name) { return Array.prototype.map.call(form.querySelectorAll('input[name="' + name + '"]:checked'), function (c) { return c.value; }); }
  function valid(i) {
    var key = steps[i].getAttribute('data-key');
    if (key === 'need') return vals('need').length > 0;
    if (key === 'done') return true;
    return !!val(key);
  }
  function build() {
    var stage = form.querySelector('input[name="stage"]:checked');
    var pkg = stage ? stage.getAttribute('data-pkg') : '';
    var biz = form.biz.value.trim();
    var lines = [
      'أهلاً B.Top 👋',
      'جاي من صفحة الاستقبال على الموقع.',
      '',
      '• نوع النشاط: ' + val('type') + (biz ? ' (' + biz + ')' : ''),
      '• الوضع دلوقتي: ' + val('stage'),
      '• محتاج: ' + vals('need').join('، '),
      '• الميزانية: ' + val('budget'),
      '• البداية: ' + val('when'),
      '',
      'الباقة الأقرب: ' + pkg,
      'عايز أحجز مكالمة الـ15 دقيقة والمراجعة المجانية.'
    ];
    pkgOut.textContent = pkg;
    msg.value = lines.join('\n');
    sync();
  }
  function sync() { wa.href = 'https://wa.me/' + WA + '?text=' + encodeURIComponent(msg.value); }
  msg.addEventListener('input', sync);

  function go(i) {
    cur = Math.max(0, Math.min(i, total));
    steps.forEach(function (s, k) { s.hidden = k !== cur; });
    if (err) { err.remove(); err = null; }
    prev.hidden = cur === 0;
    next.hidden = cur === total;
    bar.style.width = ((cur + 1) / (total + 1) * 100) + '%';
    count.textContent = cur < total ? 'سؤال ' + (cur + 1) + ' من ' + total : 'آخر خطوة';
    if (cur === total) build();
    var f = steps[cur].querySelector('input, textarea, a'); if (f) f.focus({ preventScroll: true });
  }
  next.addEventListener('click', function () {
    if (!valid(cur)) {
      if (!err) { err = document.createElement('p'); err.className = 'q-err'; err.setAttribute('role', 'alert'); err.textContent = 'اختار إجابة علشان نكمّل.'; steps[cur].appendChild(err); }
      return;
    }
    go(cur + 1);
  });
  prev.addEventListener('click', function () { go(cur - 1); });
  form.addEventListener('change', function (e) {
    if (err && valid(cur)) { err.remove(); err = null; }
    if (e.target.type === 'radio' && steps[cur].getAttribute('data-key') !== 'type') setTimeout(function () { if (valid(cur)) go(cur + 1); }, 220);
  });
  form.addEventListener('submit', function (e) { e.preventDefault(); });
  var quiz = { go: go };
})();
