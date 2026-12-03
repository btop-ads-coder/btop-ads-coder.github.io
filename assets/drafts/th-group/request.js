/* Request forms + call picker for the TH Group draft. WhatsApp sending reuses draft-cart.js (.js-wa). */
(function () {
  var modal = document.getElementById('req-modal');
  var ov = document.getElementById('req-ov');
  var form = document.getElementById('req-form');
  var titleEl = document.getElementById('req-title');
  var fieldsEl = document.getElementById('req-fields');
  var hiddenWa = document.getElementById('req-send');
  var i18nEl = document.getElementById('req-i18n');
  if (!modal || !form || !i18nEl) return;
  var I = JSON.parse(i18nEl.textContent);
  var current = null;
  var lastFocus = null;

  function field(name, label, type, required, opts) {
    if (type === 'select') {
      var optsHtml = (opts || []).map(function (o) {
        return '<option value="' + o.v.replace(/"/g, '&quot;') + '">' + o.l + '</option>';
      }).join('');
      return '<label>' + label + '<select name="' + name + '"' + (required ? ' required' : '') + '><option value="">' + I.choose + '</option>' + optsHtml + '</select></label>';
    }
    if (type === 'textarea') {
      return '<label>' + label + '<textarea name="' + name + '"' + (required ? ' required' : '') + '></textarea></label>';
    }
    return '<label>' + label + '<input name="' + name + '" type="' + (type || 'text') + '"' + (required ? ' required' : '') + '></label>';
  }

  var schemas = {
    buy: {
      title: I.buyTitle,
      html: function () {
        return field('type', I.type, 'text', true) +
          field('hp', I.hp, 'text', true) +
          field('brand', I.brand, 'text', true);
      },
      build: function (v) {
        return [I.buyHead, I.type + ': ' + v.type, I.hp + ': ' + v.hp, I.brand + ': ' + v.brand].join('\n');
      }
    },
    spare: {
      title: I.spareTitle,
      html: function () {
        return field('part', I.part, 'text', true) +
          field('model', I.model, 'text', true);
      },
      build: function (v) {
        return [I.spareHead, I.part + ': ' + v.part, I.model + ': ' + v.model].join('\n');
      }
    },
    maintain: {
      title: I.maintainTitle,
      html: function () {
        return field('area', I.area, 'text', true) +
          field('count', I.count, 'text', true) +
          field('issue', I.issue, 'textarea', true);
      },
      build: function (v) {
        return [I.maintainHead, I.area + ': ' + v.area, I.count + ': ' + v.count, I.issue + ': ' + v.issue].join('\n');
      }
    },
    inspect: {
      title: I.inspectTitle,
      html: function () {
        return field('kind', I.kind, 'select', true, [
          { v: I.kindInspect, l: I.kindInspect },
          { v: I.kindInstall, l: I.kindInstall }
        ]) + field('area', I.area, 'text', true) + field('count', I.count, 'text', true);
      },
      build: function (v) {
        return [I.inspectHead, I.kind + ': ' + v.kind, I.area + ': ' + v.area, I.count + ': ' + v.count].join('\n');
      }
    }
  };

  function openReq(type) {
    var s = schemas[type];
    if (!s) return;
    current = type;
    lastFocus = document.activeElement;
    titleEl.textContent = s.title;
    fieldsEl.innerHTML = s.html();
    form.reset();
    ov.hidden = false;
    modal.hidden = false;
    document.body.classList.add('req-open');
    var first = fieldsEl.querySelector('input, select, textarea');
    if (first) first.focus();
  }
  function closeReq() {
    current = null;
    ov.hidden = true;
    modal.hidden = true;
    document.body.classList.remove('req-open');
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }

  var callPick = document.getElementById('call-pick');
  var callOv = document.getElementById('call-pick-ov');
  var lastCallFocus = null;
  function openCall(from) {
    if (!callPick) return;
    lastCallFocus = from || document.activeElement;
    callPick.hidden = false;
    if (callOv) callOv.hidden = false;
    callPick.setAttribute('aria-hidden', 'false');
    document.body.classList.add('call-pick-open');
    var first = callPick.querySelector('a, button');
    if (first) first.focus();
  }
  function closeCall() {
    if (!callPick || callPick.hidden) return;
    callPick.hidden = true;
    callPick.setAttribute('aria-hidden', 'true');
    if (callOv) callOv.hidden = true;
    document.body.classList.remove('call-pick-open');
    if (lastCallFocus && lastCallFocus.focus) lastCallFocus.focus();
  }

  document.addEventListener('click', function (e) {
    var req = e.target.closest('.js-request');
    if (req) { e.preventDefault(); openReq(req.getAttribute('data-request')); return; }
    if (e.target.closest('.req-x') || e.target === ov) { e.preventDefault(); closeReq(); return; }
    var call = e.target.closest('.js-call');
    if (call) { e.preventDefault(); openCall(call); return; }
    if (e.target.closest('.call-pick-x') || e.target === callOv) { e.preventDefault(); closeCall(); return; }
  });

  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    if (modal && !modal.hidden) { closeReq(); return; }
    if (callPick && !callPick.hidden) closeCall();
  });

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (!current || !schemas[current]) return;
    var data = {};
    Array.prototype.forEach.call(form.elements, function (el) {
      if (el.name) data[el.name] = (el.value || '').trim();
    });
    var msg = schemas[current].build(data);
    closeReq();
    if (!hiddenWa) return;
    hiddenWa.setAttribute('data-greet', msg);
    hiddenWa.setAttribute('data-mode', 'greet');
    hiddenWa.click();
  });
})();
