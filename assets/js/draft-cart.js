/* Demo cart for a client draft. Persists in localStorage.
   WhatsApp number: digits only, with country code, no + or spaces.
   Keep this in sync with WA_NUMBER in /workspace/btop/drafts_build/build.py — the catalog value wins after a rebuild. */
var WA_NUMBER = '201272252236';

(function () {
  var catEl = document.getElementById('draft-catalog');
  if (!catEl) return;
  var catalog = JSON.parse(catEl.textContent);
  var KEY = catalog.storageKey;
  var I = catalog.i18n;
  var byId = {};
  catalog.products.forEach(function (p) { byId[p.id] = p; });
  var number = String(catalog.waNumber || WA_NUMBER || '').replace(/\D/g, '');

  var drawer = document.getElementById('cart-drawer');
  var ov = document.getElementById('cart-ov');
  var itemsEl = document.getElementById('cart-items');
  var titleEl = document.getElementById('cart-title');
  var badge = document.querySelector('.dcart-badge');
  var openBtn = document.querySelector('.dcart');
  var toastEl = document.getElementById('draft-toast');
  var lastFocus = null;
  var toastTimer = null;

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
        '<div class="cart-it-side"><span class="ph">' + I.price + '</span><br>' +
        '<button type="button" class="cart-rm js-rm">' + I.remove + '</button></div></article>';
    }).join('');
  }

  function orderText(items) {
    var lines = [I.orderHead, ''];
    items.forEach(function (it) {
      var p = byId[it.id];
      lines.push('• ' + p.name);
      (p.variants || []).forEach(function (v) { lines.push('  ' + v[0] + ': ' + v[1]); });
      lines.push('  ' + I.qty + ': ' + it.qty);
      lines.push('');
    });
    return lines.join('\n').trim();
  }

  function waUrl(text) {
    return 'https://wa.me/' + number + '?text=' + encodeURIComponent(text);
  }
  function openWhatsApp(text) {
    window.open(waUrl(text), '_blank', 'noopener');
  }
  function sendOrder(requireItems) {
    var items = load();
    if (requireItems && !items.length) { toast(I.empty); return; }
    openWhatsApp(items.length ? orderText(items) : I.greet);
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
    if (e.target.closest('.js-checkout') || e.target.closest('.js-wa-cart')) {
      e.preventDefault();
      sendOrder(true);
      return;
    }
    if (e.target.closest('.js-wa')) {
      e.preventDefault();
      sendOrder(false);
    }
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && drawer.classList.contains('is-open')) closeCart();
  });

  render();
})();
