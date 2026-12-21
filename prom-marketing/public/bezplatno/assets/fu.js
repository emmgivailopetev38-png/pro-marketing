// Номерира страниците (03 / 10) и мащабира 1080-те пиксела по ширината на екрана.
(function () {
  var pages = document.querySelectorAll('.page');
  var total = pages.length;
  pages.forEach(function (p, i) {
    var n = p.querySelector('.top .num');
    if (n) n.textContent = String(i + 1).padStart(2, '0') + ' / ' + String(total).padStart(2, '0');
    p.setAttribute('data-n', String(i + 1).padStart(2, '0'));
  });
  // проверка: съдържание, което влиза в долната лента или излиза от страницата
  function checkOverflow() {
    var bad = [];
    pages.forEach(function (p, i) {
      var pr = p.getBoundingClientRect();
      var limit = pr.top + (pr.height * (1350 - 112) / 1350);
      Array.prototype.forEach.call(p.children, function (c) {
        if (c.classList.contains('top') || c.classList.contains('bot') || c.classList.contains('cover-photo') || c.classList.contains('spacer')) return;
        if (c.getBoundingClientRect().bottom > limit + 1) { bad.push(i + 1); p.style.outline = '12px solid #ff2d55'; }
      });
    });
    var uniq = bad.filter(function (v, k) { return bad.indexOf(v) === k; });
    document.body.setAttribute('data-overflow', uniq.join(','));
  }
  if (/[?&]sheet/.test(location.search)) {
    // преглед: страниците в мрежа, по 3 на ред
    document.body.style.cssText = 'display:flex;flex-wrap:wrap;gap:24px;padding:24px;background:#c9c9d6;zoom:.5;width:3400px';
    pages.forEach(function (p) { p.style.margin = '0'; });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(checkOverflow); else checkOverflow();
    return;
  }
  if (/[?&]check/.test(location.search)) {
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(checkOverflow); else checkOverflow();
  }
  function fit() {
    if (window.matchMedia && window.matchMedia('print').matches) { document.body.style.zoom = ''; return; }
    var w = Math.min(window.innerWidth, document.documentElement.clientWidth);
    var z = Math.min(1, (w - 16) / 1080);
    document.body.style.zoom = z < 1 ? z : '';
  }
  window.addEventListener('resize', fit);
  window.addEventListener('beforeprint', function () { document.body.style.zoom = ''; });
  fit();
})();
