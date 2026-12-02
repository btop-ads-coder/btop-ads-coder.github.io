/* Marks a draft as ended after its date (data-expires, ISO). No tracking, no network. */
(function () {
  var now = Date.now();
  function ended(el) { var d = Date.parse(el.getAttribute('data-expires')); return d && now > d; }
  document.querySelectorAll('.draft-card[data-expires]').forEach(function (card) {
    if (!ended(card)) return;
    card.classList.add('expired');
    var l = card.querySelector('.js-label'); if (l) l.textContent = l.getAttribute('data-expired');
  });
  var b = document.body;
  if (b && b.hasAttribute('data-expires') && ended(b)) {
    b.classList.add('is-expired');
    var x = document.querySelector('.dexpired'); if (x) x.hidden = false;
  }
})();
