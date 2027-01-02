/* promarketing.pw · календарът на кампанията, вграден в друга страница.

   Слага се с два реда:
     <div id="pm-kalendar" data-ot="vsl"></div>
     <script src="https://promarketing.pw/vgradi/kalendar.js" async></script>

   Какво прави:
   - слага рамка с календара в кутията, щом тя се покаже на екрана;
   - пренася в нея ot, utm_source, utm_medium, utm_campaign, utm_content, utm_term и fbclid от
     адреса на страницата, за да се вижда в CRM-а кой откъде е; data-ot е името по подразбиране;
   - държи рамката висока колкото календара и води страницата до формата и до потвърждението;
   - PMKalendar.popalni({ ime, telefon, imeil, firma }) попълва формата с вече написаното;
   - след записан час пуска на document събитието "pm-kalendar:zapisan" (detail: chas, sabitia);
   - data-sled="/blagodarya" праща човека на тази страница след записа.
   В адреса на рамката не влизат име, телефон или имейл: те минават само със съобщение до promarketing.pw. */
(function () {
  "use strict";
  var w = window;
  var d = document;
  if (w.PMKalendar && w.PMKalendar.zareden) return;

  /* Рамката винаги е от promarketing.pw, и когато скриптът е зареден през www или е копиран другаде.
     Само при разработка на localhost сочи към локалния сайт. */
  var SAIT = "https://promarketing.pw";
  try {
    var otkade = d.currentScript && d.currentScript.src ? new URL(d.currentScript.src) : null;
    if (otkade && (otkade.hostname === "localhost" || otkade.hostname === "127.0.0.1")) SAIT = otkade.origin;
  } catch {
    /* остава promarketing.pw */
  }
  var PRENASYA = ["ot", "utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term", "fbclid"];
  var POLETA = { ime: 120, telefon: 40, imeil: 200, firma: 200 };
  var ramki = [];
  var chakashti = null;

  function adres(kutiya) {
    var p = new URLSearchParams();
    var ot = kutiya.getAttribute("data-ot");
    if (ot) p.set("ot", ot);
    var otStranicata = new URLSearchParams(w.location.search);
    for (var i = 0; i < PRENASYA.length; i++) {
      var v = otStranicata.get(PRENASYA[i]);
      if (v) p.set(PRENASYA[i], v);
    }
    p.set("str", (w.location.hostname + w.location.pathname).slice(0, 80));
    return SAIT + "/kampania/vgradi?" + p.toString();
  }

  function napravi(kutiya) {
    if (kutiya.__pmKalendar) return;
    var ramka = d.createElement("iframe");
    ramka.src = adres(kutiya);
    ramka.title = "Избери ден и час";
    ramka.setAttribute("scrolling", "no");
    ramka.style.cssText = "display:block;width:100%;height:" + (parseInt(kutiya.getAttribute("data-visochina"), 10) || 640) + "px;border:0;border-radius:16px;background:#fff";
    kutiya.appendChild(ramka);
    var zapis = { ramka: ramka, kutiya: kutiya, gotov: false };
    kutiya.__pmKalendar = zapis;
    ramki.push(zapis);
  }

  /* Рамката се прави, щом кутията наближи екрана: скрита кутия (display:none) чака да я покажат. */
  function sledi(kutiya) {
    if (kutiya.__pmSledi) return;
    kutiya.__pmSledi = true;
    if (kutiya.hasAttribute("data-vednaga") || typeof w.IntersectionObserver !== "function") return napravi(kutiya);
    var nabliudatel = new w.IntersectionObserver(
      function (zapisi) {
        for (var i = 0; i < zapisi.length; i++) {
          if (zapisi[i].isIntersecting) {
            nabliudatel.disconnect();
            napravi(kutiya);
            return;
          }
        }
      },
      { rootMargin: "800px 0px" }
    );
    nabliudatel.observe(kutiya);
  }

  function nameri() {
    var kutii = d.querySelectorAll("#pm-kalendar, [data-pm-kalendar]");
    for (var i = 0; i < kutii.length; i++) sledi(kutii[i]);
    return kutii;
  }

  function pratiPoleta(zapis) {
    if (!chakashti || !zapis.gotov || !zapis.ramka.contentWindow) return;
    zapis.ramka.contentWindow.postMessage({ tip: "pm-kalendar:popalni", poleta: chakashti }, SAIT);
  }

  function pokazhi(zapis, otgore) {
    var y = zapis.ramka.getBoundingClientRect().top + otgore;
    var ekran = w.innerHeight || d.documentElement.clientHeight || 0;
    if (y >= 0 && y <= ekran * 0.45) return;
    var otstap = parseInt(zapis.kutiya.getAttribute("data-otstap"), 10) || 16;
    var tiho = !!(w.matchMedia && w.matchMedia("(prefers-reduced-motion: reduce)").matches);
    w.scrollTo({ top: Math.max(0, (w.pageYOffset || 0) + y - otstap), behavior: tiho ? "auto" : "smooth" });
  }

  function zapisan(zapis, danni) {
    var podrobno = {
      chas: typeof danni.chas === "string" ? danni.chas : null,
      sabitia: danni.sabitia && typeof danni.sabitia === "object" ? danni.sabitia : {}
    };
    try {
      d.dispatchEvent(new w.CustomEvent("pm-kalendar:zapisan", { detail: podrobno }));
    } catch {
      /* стар браузър: записът е направен, само събитието липсва */
    }
    var sled = zapis.kutiya.getAttribute("data-sled");
    if (sled && /^(https?:\/\/|\/(?!\/))/i.test(sled)) {
      w.setTimeout(function () {
        w.location.href = sled;
      }, 1500);
    }
  }

  w.addEventListener("message", function (e) {
    if (e.origin !== SAIT || !e.data || typeof e.data !== "object") return;
    var zapis = null;
    for (var i = 0; i < ramki.length; i++) if (ramki[i].ramka.contentWindow === e.source) zapis = ramki[i];
    if (!zapis) return;
    var tip = e.data.tip;
    if (tip === "pm-kalendar:gotov") {
      zapis.gotov = true;
      pratiPoleta(zapis);
    } else if (tip === "pm-kalendar:visochina") {
      var visochina = Number(e.data.visochina);
      if (visochina > 0 && visochina < 20000) zapis.ramka.style.height = Math.ceil(visochina) + "px";
    } else if (tip === "pm-kalendar:pokazhi") {
      pokazhi(zapis, Number(e.data.otgore) || 0);
    } else if (tip === "pm-kalendar:zapisan") {
      zapisan(zapis, e.data);
    }
  });

  w.PMKalendar = {
    zareden: true,
    /* Търси кутиите наново: за страници, които ги слагат след зареждането. */
    nameri: nameri,
    /* Прави рамките веднага, без да чака кутията да наближи екрана. */
    pokazhi: function () {
      var kutii = nameri();
      for (var i = 0; i < kutii.length; i++) napravi(kutii[i]);
    },
    /* Вече известното за човека: { ime, telefon, imeil, firma }. Стига само до promarketing.pw. */
    popalni: function (poleta) {
      if (!poleta || typeof poleta !== "object") return;
      var chisti = chakashti || {};
      var ima = false;
      for (var ime in POLETA) {
        if (typeof poleta[ime] === "string" && poleta[ime].trim()) {
          chisti[ime] = poleta[ime].trim().slice(0, POLETA[ime]);
          ima = true;
        }
      }
      if (!ima) return;
      chakashti = chisti;
      w.PMKalendar.pokazhi();
      for (var i = 0; i < ramki.length; i++) pratiPoleta(ramki[i]);
    }
  };

  if (d.readyState === "loading") d.addEventListener("DOMContentLoaded", nameri);
  else nameri();
})();
