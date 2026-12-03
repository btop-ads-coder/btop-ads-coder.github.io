/* Weekly offers for a client draft. Data lives in offers.json next to the page
   (or assets/drafts/<slug>/offers.json). validFrom / validThrough are YYYY-MM-DD
   in Africa/Cairo. Leave them empty and the countdown stays a template.
   Set period to "week" (default) or "month" to switch the heading labels. */
(function () {
  var root = document.getElementById('offers-root');
  var src = document.getElementById('offers-data');
  if (!root) return;

  var CAIRO_OFFSET = '+02:00'; /* EET; the JSON dates are calendar days in Cairo. */

  function endOfDay(iso) {
    if (!iso) return null;
    /* Interpret the end date as 23:59:59 Cairo. */
    return new Date(iso + 'T23:59:59' + CAIRO_OFFSET);
  }
  function startOfDay(iso) {
    if (!iso) return null;
    return new Date(iso + 'T00:00:00' + CAIRO_OFFSET);
  }
  function pad(n) { return n < 10 ? '0' + n : String(n); }

  function remain(end) {
    var ms = end.getTime() - Date.now();
    if (ms <= 0) return null;
    var s = Math.floor(ms / 1000);
    return {
      d: Math.floor(s / 86400),
      h: Math.floor((s % 86400) / 3600),
      m: Math.floor((s % 3600) / 60),
      s: s % 60
    };
  }

  function tick(el, end) {
    function draw() {
      var r = remain(end);
      if (!r) {
        el.textContent = el.getAttribute('data-ended') || 'العرض انتهى.';
        var card = el.closest('.offer-card');
        if (card) card.setAttribute('hidden', '');
        return false;
      }
      el.innerHTML =
        '<span><b>' + r.d + '</b> يوم</span>' +
        '<span><b>' + pad(r.h) + '</b> ساعة</span>' +
        '<span><b>' + pad(r.m) + '</b> دقيقة</span>' +
        '<span><b>' + pad(r.s) + '</b> ثانية</span>';
      return true;
    }
    if (draw()) setInterval(draw, 1000);
  }

  function apply(data) {
    var period = data.period === 'month' ? 'month' : 'week';
    var title = period === 'month' ? (data.monthTitle || 'عروض الشهر') : (data.weekTitle || 'عروض الأسبوع');
    var h = root.querySelector('[data-offers-title]');
    if (h) h.textContent = title;
    document.querySelectorAll('[data-offers-period-label]').forEach(function (el) {
      el.textContent = title;
    });

    var cards = root.querySelectorAll('[data-offer-id]');
    (data.offers || []).forEach(function (off) {
      var card = root.querySelector('[data-offer-id="' + off.id + '"]');
      if (!card) return;
      if (off.empty) { card.setAttribute('hidden', ''); return; }
      var end = endOfDay(off.validThrough);
      var start = startOfDay(off.validFrom);
      if (start && Date.now() < start.getTime()) {
        /* Not started: keep visible, no ticking down yet. */
      }
      var cd = card.querySelector('[data-countdown]');
      if (cd) {
        if (end) tick(cd, end);
        else cd.textContent = cd.getAttribute('data-template') || 'حط تاريخ البداية والنهاية في ملف العروض، والعدّاد يشتغل لوحده.';
      }
    });
  }

  function boot(data) { try { apply(data); } catch (e) { /* keep the static markup */ } }

  if (src && src.textContent.trim()) {
    try { boot(JSON.parse(src.textContent)); return; } catch (e) {}
  }
  var url = root.getAttribute('data-src');
  if (!url) return;
  fetch(url, { credentials: 'same-origin' }).then(function (r) { return r.json(); }).then(boot).catch(function () {});
})();
