/* Demo cart for a client draft. Persists in localStorage.
   WhatsApp branches live in the draft catalog (from build.py).
   Keep the fallback below in sync with WA_NUMBER in /workspace/btop/drafts_build/build.py —
   the catalog value wins after a rebuild. */
var WA_NUMBER = '201272252236';

(function () {
  var catEl = document.getElementById('draft-catalog');
  if (!catEl) return;
  var catalog = JSON.parse(catEl.textContent);
  var KEY = catalog.storageKey;
  var I = catalog.i18n;
  var byId = {};
  catalog.products.forEach(function (p) { byId[p.id] = p; });

  var branches = (catalog.waBranches && catalog.waBranches.length)
    ? catalog.waBranches
    : [{ id: 'default', number: String(catalog.waNumber || WA_NUMBER || '').replace(/\D/g, ''), name: '' }];
  branches = branches.map(function (b) {
    return { id: b.id, number: String(b.number || '').replace(/\D/g, ''), name: b.name || '' };
  }).filter(function (b) { return b.number; });

  var drawer = document.getElementById('cart-drawer');
  var ov = document.getElementById('cart-ov');
  var itemsEl = document.getElementById('cart-items');
  var titleEl = document.getElementById('cart-title');
  var badge = document.querySelector('.dcart-badge');
  var openBtn = document.querySelector('.dcart');
  var toastEl = document.getElementById('draft-toast');
  var lastFocus = null;
  var lastPickFocus = null;
  var toastTimer = null;
  var pending = null; /* { mode: 'order' | 'greet' } */

  var pick = document.getElementById('wa-pick');
  var pickOv = document.getElementById('wa-pick-ov');
  var pickTitle = document.getElementById('wa-pick-title');
  var pickBtns = document.getElementById('wa-pick-btns');

  function load() {
    try {
      var raw = JSON.parse(localStorage.getItem(KEY) || '[]');
      return Array.isArray(raw) ? raw.filter(function (it) { return it && byId[it.id] && it.qty > 0; }) : [];
    } catch (e) { return []; }
  }
  function save(items) { localStorage.setItem(KEY, JSON.stringify(items)); render(items); }
  function count(items) { return items.reduce(function (n, it) { return n + it.qty; }, 0); }

  function toast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add('is-on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove('is-on'); }, 3200);
  }

  function openCart() {
    lastFocus = document.activeElement;
    drawer.classList.add('is-open');
    ov.classList.add('is-open');
    ov.hidden = false;
    document.body.classList.add('cart-open');
    if (openBtn) openBtn.setAttribute('aria-expanded', 'true');
    drawer.setAttribute('aria-hidden', 'false');
    var x = drawer.querySelector('.cart-x');
    if (x) x.focus();
  }
  function closeCart() {
    closePicker();
    drawer.classList.remove('is-open');
    ov.classList.remove('is-open');
    ov.hidden = true;
    document.body.classList.remove('cart-open');
    if (openBtn) openBtn.setAttribute('aria-expanded', 'false');
    drawer.setAttribute('aria-hidden', 'true');
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }

  function add(id, open) {
    if (!byId[id]) return;
    var items = load();
    var found = items.filter(function (it) { return it.id === id; })[0];
    if (found) found.qty += 1;
    else items.push({ id: id, qty: 1 });
    save(items);
    if (open) openCart();
  }
  function setQty(id, qty) {
    var items = load();
    if (qty < 1) items = items.filter(function (it) { return it.id !== id; });
    else items.forEach(function (it) { if (it.id === id) it.qty = qty; });
    save(items);
  }

  /* Optional real price (EFH draft): p.price / p.was are plain text from build. Without p.price the dashed placeholder is shown (Galna Nono). */
  function priceHtml(p) {
    if (!p.price) return '<span class="ph">' + I.price + '</span>';
    return (p.was ? '<s class="cart-was">' + p.was + '</s> ' : '') + '<b class="cart-price">' + p.price + '</b>';
  }

  function variantText(p) {
    return (p.variants || []).map(function (v) { return v[0] + ': ' + v[1]; }).join('\n');
  }

  function render(items) {
    items = items || load();
    var n = count(items);
    if (titleEl) titleEl.textContent = I.title.replace('{n}', String(n));
    if (badge) {
      badge.textContent = String(n);
      if (n) badge.removeAttribute('hidden'); else badge.setAttribute('hidden', '');
    }
    if (openBtn) openBtn.setAttribute('aria-label', I.title.replace('{n}', String(n)));
    var totalEl = document.getElementById('cart-total');
    if (totalEl) {
      var priced = items.length && items.every(function (it) { return byId[it.id].priceNum; });
      if (priced) {
        var sum = items.reduce(function (t, it) { return t + byId[it.id].priceNum * it.qty; }, 0);
        totalEl.innerHTML = '<b class="cart-price">' + sum.toLocaleString('en-US') + ' ' + (I.cur || '') + '</b>';
      } else {
        totalEl.innerHTML = '<span class="ph">' + I.price + '</span>';
      }
    }
    if (!itemsEl) return;
    if (!items.length) {
      itemsEl.innerHTML = '<p class="cart-empty">' + I.empty + '</p>';
      return;
    }
    itemsEl.innerHTML = items.map(function (it) {
      var p = byId[it.id];
      var vars = variantText(p);
      return '<article class="cart-it" data-id="' + p.id + '">' +
        '<img src="' + p.img + '" alt="" width="84" height="92">' +
        '<div><h3>' + p.name + '</h3>' +
        (vars ? '<span class="cart-var">' + vars.replace(/\n/g, '<br>') + '</span>' : '') +
        '<div class="qty" role="group" aria-label="' + I.qty + '">' +
          '<button type="button" class="js-dec" aria-label="' + I.minus + '">−</button>' +
          '<span>' + it.qty + '</span>' +
          '<button type="button" class="js-inc" aria-label="' + I.plus + '">+</button>' +
        '</div></div>' +
        '<div class="cart-it-side">' + priceHtml(p) + '<br>' +
        '<button type="button" class="cart-rm js-rm">' + I.remove + '</button></div></article>';
    }).join('');
  }

  function orderText(items, branch) {
    var lines = [I.orderHead];
    if (branch && branch.name) lines.push(branch.name);
    lines.push('');
    items.forEach(function (it) {
      var p = byId[it.id];
      lines.push('• ' + p.name);
      (p.variants || []).forEach(function (v) { lines.push('  ' + v[0] + ': ' + v[1]); });
      lines.push('  ' + I.qty + ': ' + it.qty);
      if (p.price && I.priceLbl) lines.push('  ' + I.priceLbl + ': ' + p.price);
      lines.push('');
    });
    if (I.priceNote) lines.push(I.priceNote);
    return lines.join('\n').trim();
  }

  function branchById(id) {
    var found = branches.filter(function (b) { return b.id === id; })[0];
    return found || branches[0];
  }

  function waUrl(number, text) {
    return 'https://wa.me/' + number + '?text=' + encodeURIComponent(text);
  }

  function messageFor(mode, branch, greet) {
    var items = load();
    if (mode === 'order') {
      if (!items.length) return null;
      return orderText(items, branch);
    }
    if (mode === 'auto') {
      return items.length ? orderText(items, branch) : (greet || I.greet);
    }
    return greet || I.greet;
  }

  function sendTo(branch, mode, greet) {
    var text = messageFor(mode, branch, greet);
    if (text == null) { toast(I.empty); return; }
    window.open(waUrl(branch.number, text), '_blank', 'noopener');
  }

  function fillPicker() {
    if (!pickBtns || pickBtns.childElementCount) return;
    pickBtns.innerHTML = branches.map(function (b) {
      return '<button type="button" class="dbtn dbtn-wa js-wa-branch" data-branch="' + b.id + '">' +
        (b.name || '') + '</button>';
    }).join('');
  }

  function openPicker(mode, title, fromEl, greet) {
    if (!pick || !branches.length) return;
    /* One WhatsApp number only: no picker, send straight away. */
    if (branches.length === 1) {
      if (mode === 'order' && !load().length) { toast(I.empty); return; }
      sendTo(branches[0], mode, greet || null);
      return;
    }
    pending = { mode: mode, greet: greet || null };
    lastPickFocus = fromEl || document.activeElement;
    fillPicker();
    if (pickTitle) pickTitle.textContent = title || I.pickBranch;
    pick.hidden = false;
    if (pickOv) { pickOv.hidden = false; pickOv.classList.add('is-open'); }
    pick.classList.add('is-open');
    pick.setAttribute('aria-hidden', 'false');
    document.body.classList.add('wa-pick-open');
    var first = pick.querySelector('.js-wa-branch');
    if (first) first.focus();
  }

  function closePicker() {
    if (!pick || pick.hidden) return;
    pending = null;
    pick.classList.remove('is-open');
    pick.hidden = true;
    pick.setAttribute('aria-hidden', 'true');
    if (pickOv) { pickOv.classList.remove('is-open'); pickOv.hidden = true; }
    document.body.classList.remove('wa-pick-open');
    if (lastPickFocus && lastPickFocus.focus) lastPickFocus.focus();
  }

  function resolveMode(el, fallback) {
    var m = el && el.getAttribute('data-mode');
    return m || fallback;
  }

  document.addEventListener('click', function (e) {
    var addBtn = e.target.closest('.js-add');
    if (addBtn) {
      e.preventDefault();
      add(addBtn.getAttribute('data-add'), addBtn.getAttribute('data-open') === '1');
      return;
    }
    if (e.target.closest('.dcart')) { openCart(); return; }
    if (e.target.closest('.cart-x') || e.target === ov) { closeCart(); return; }
    var it = e.target.closest('.cart-it');
    if (it) {
      var id = it.getAttribute('data-id');
      var row = load().filter(function (x) { return x.id === id; })[0];
      if (e.target.closest('.js-inc')) setQty(id, (row ? row.qty : 0) + 1);
      else if (e.target.closest('.js-dec')) setQty(id, (row ? row.qty : 1) - 1);
      else if (e.target.closest('.js-rm')) setQty(id, 0);
      return;
    }

    if (e.target.closest('.wa-pick-x') || e.target === pickOv) {
      e.preventDefault();
      closePicker();
      return;
    }

    var branchBtn = e.target.closest('[data-branch]');
    if (branchBtn && (branchBtn.classList.contains('js-wa-branch') || branchBtn.classList.contains('js-wa') || branchBtn.classList.contains('js-wa-cart') || branchBtn.classList.contains('js-checkout') || branchBtn.classList.contains('js-wa-info'))) {
      e.preventDefault();
      var mode = pending ? pending.mode : resolveMode(branchBtn, 'greet');
      var br = branchById(branchBtn.getAttribute('data-branch'));
      if (mode === 'order' && !load().length) { toast(I.empty); return; }
      var g = (pending && pending.greet) || branchBtn.getAttribute('data-greet') || null;
      sendTo(br, mode, g);
      closePicker();
      return;
    }

    if (e.target.closest('.js-checkout')) {
      e.preventDefault();
      if (!load().length) { toast(I.empty); return; }
      openPicker('order', I.pickOrder, e.target.closest('.js-checkout'));
      return;
    }
    if (e.target.closest('.js-wa-info')) {
      e.preventDefault();
      openPicker('greet', I.pickInfo, e.target.closest('.js-wa-info'));
      return;
    }
    if (e.target.closest('.js-wa-cart')) {
      e.preventDefault();
      if (!load().length) { toast(I.empty); return; }
      openPicker('order', I.pickOrder, e.target.closest('.js-wa-cart'));
      return;
    }
    if (e.target.closest('.js-wa')) {
      e.preventDefault();
      var wa = e.target.closest('.js-wa');
      openPicker(resolveMode(wa, 'auto'), I.pickBranch, wa, wa.getAttribute('data-greet'));
    }
  });

  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    if (pick && !pick.hidden) { closePicker(); return; }
    if (drawer && drawer.classList.contains('is-open')) closeCart();
  });

  render();
})();
