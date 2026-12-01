/* B.Top welcome page: hover/tap menus, questionnaire -> WhatsApp message. No dependencies. */
(function () {
  'use strict';
  /* ===== Config =====
     VIDEO_ID: the YouTube video ID of the B.Top ad video (the part after v= or youtu.be/).
     Leave it empty to show the "coming soon" poster. One value, used by both /ar/welcome/ and /en/welcome/. */
  var VIDEO_ID = '';
  var WA = '201096600559';
  var EN = document.documentElement.lang === 'en';
  var L = EN ? {
    hello: 'Hello B.Top 👋', from: 'I found you through the welcome page on your website.', type: 'Business', stage: 'Where I am now',
    need: 'What I need', budget: 'Budget', when: 'Start', pkg: 'Closest package', book: "I'd like to book the 15-minute call and the free review.",
    sep: ', ', q: function (a, b) { return 'Question ' + a + ' of ' + b; }, last: 'Last step', err: 'Choose an answer to continue.', play: 'Play the video'
  } : {
    hello: 'أهلاً B.Top 👋', from: 'جاي من صفحة الاستقبال على الموقع.', type: 'نوع النشاط', stage: 'الوضع دلوقتي',
    need: 'محتاج', budget: 'الميزانية', when: 'البداية', pkg: 'الباقة الأقرب', book: 'عايز أحجز مكالمة الـ15 دقيقة والمراجعة المجانية.',
    sep: '، ', q: function (a, b) { return 'سؤال ' + a + ' من ' + b; }, last: 'آخر خطوة', err: 'اختار إجابة علشان نكمّل.', play: 'شغّل الفيديو'
  };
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
      L.hello, L.from, '',
      '• ' + L.type + ': ' + val('type') + (biz ? ' (' + biz + ')' : ''),
      '• ' + L.stage + ': ' + val('stage'),
      '• ' + L.need + ': ' + vals('need').join(L.sep),
      '• ' + L.budget + ': ' + val('budget'),
      '• ' + L.when + ': ' + val('when'),
      '', L.pkg + ': ' + pkg, L.book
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
    count.textContent = cur < total ? L.q(cur + 1, total) : L.last;
    if (cur === total) build();
    var f = steps[cur].querySelector('input, textarea, a'); if (f) f.focus({ preventScroll: true });
  }
  next.addEventListener('click', function () {
    if (!valid(cur)) {
      if (!err) { err = document.createElement('p'); err.className = 'q-err'; err.setAttribute('role', 'alert'); err.textContent = L.err; steps[cur].appendChild(err); }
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

  /* Video slot: poster until VIDEO_ID is set; then a play button that loads the YouTube embed on click. */
  var slot = document.querySelector('[data-video]');
  if (slot && /^[A-Za-z0-9_-]{6,20}$/.test(VIDEO_ID)) {
    slot.classList.add('has-video');
    var play = document.createElement('button');
    play.type = 'button'; play.className = 'video-play';
    play.setAttribute('aria-label', L.play);
    play.style.backgroundImage = 'url(https://i.ytimg.com/vi/' + VIDEO_ID + '/hqdefault.jpg)';
    play.innerHTML = '<span aria-hidden="true"></span>';
    slot.innerHTML = ''; slot.appendChild(play);
    play.addEventListener('click', function () {
      var f = document.createElement('iframe');
      f.src = 'https://www.youtube-nocookie.com/embed/' + VIDEO_ID + '?autoplay=1&rel=0';
      f.title = slot.getAttribute('data-title') || 'B.Top';
      f.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share';
      f.allowFullscreen = true; f.loading = 'lazy';
      slot.innerHTML = ''; slot.appendChild(f);
    });
  }
})();
