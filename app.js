// Andebu Pulse – skrevet i gammeldags JavaScript (ES5) så det virker på TV-nettlesere også.
(function () {
  var DAG = ['søndag', 'mandag', 'tirsdag', 'onsdag', 'torsdag', 'fredag', 'lørdag'];
  var MND = ['januar', 'februar', 'mars', 'april', 'mai', 'juni', 'juli', 'august', 'september', 'oktober', 'november', 'desember'];
  var MK = ['jan', 'feb', 'mars', 'apr', 'mai', 'juni', 'juli', 'aug', 'sep', 'okt', 'nov', 'des'];
  var BG = { red: 'linear-gradient(160deg,#d71f26,#8f1218)', blue: 'linear-gradient(160deg,#2a57b4,#16316e)', dark: 'linear-gradient(160deg,#3a4360,#1d2330)' };
  var FARGER = ['red', 'blue', 'dark'];
  var DATA = null, slides = [], tabs = document.querySelectorAll('.tabs b'), cur = 0, t0 = new Date().getTime(), DUR = 15000;

  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function pad(n) { return n < 10 ? '0' + n : '' + n; }
  function idagISO() { var d = new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function minutter(hm) { return +hm.slice(0, 2) * 60 + +hm.slice(3, 5); }

  function qr(url) { return '<div class="qr" data-u="' + esc(url) + '"></div>'; }
  function more(url, tittel, under) { return '<div class="more">' + qr(url) + '<div><b>' + esc(tittel) + '</b><span>' + esc(under) + '</span></div></div>'; }

  // ---------- Side 1: I dag ----------
  function sideIdag() {
    var d = DATA, n = d.innhold.nesteKamp, now = new Date(), mins = now.getHours() * 60 + now.getMinutes();
    var okter = d.iDag || [], kamper = [], tren = [];
    for (var i = 0; i < okter.length; i++) (okter[i].kamp ? kamper : tren).push(okter[i]);
    function rad(o) {
      var a = minutter(o.fra), b = o.til ? minutter(o.til) : a + 90, paa = mins >= a && mins < b;
      if (mins >= b) return '';
      return '<div class="row' + (paa ? ' now' : '') + '"><div class="t">' + esc(o.fra) + '</div><div><div class="team">' + esc(o.lag) + '</div>' +
        (o.til ? '<div class="sub">til ' + esc(o.til) + '</div>' : '') + '</div><div class="pill">' + (paa ? 'Pågår · ' : '') + esc(o.bane || '') + '</div></div>';
    }
    var kh = '', th = '';
    for (i = 0; i < kamper.length; i++) kh += rad(kamper[i]);
    for (i = 0; i < tren.length; i++) th += rad(tren[i]);
    if (!kh) kh = '<div class="empty"><b>Ingen flere kamper i dag</b>' + (n && n.dato >= idagISO() ? 'Neste kamp: ' + esc(n.hjemme) + ' – ' + esc(n.borte) + ', ' + esc(n.tekst) + ' på ' + esc(n.bane) + '.' : '') + '</div>';
    if (!th) th = d.iDag === null
      ? '<div class="empty"><b>Fikk ikke hentet treninger</b>Se banekalenderen på andebufotball.no.</div>'
      : '<div class="empty"><b>Ingen flere treninger i dag</b>God kveld!</div>';
    return '<section class="slide" data-g="0"><h2>I dag <small>' + esc(DAG[now.getDay()] + ' ' + now.getDate() + '. ' + MND[now.getMonth()]) + '</small></h2><div class="cols">' +
      '<div class="panel"><h3><span class="dot" style="background:var(--red)"></span>Dagens kamper</h3>' + kh +
      '<p style="font-size:1.4em;color:var(--mute);margin-top:2em">Kampoppsett og bane kan endres. Ta kontakt med sportslig leder ved spørsmål.</p></div>' +
      '<div class="panel"><h3><span class="dot" style="background:var(--blue)"></span>Treninger i dag</h3>' + th + '</div></div></section>';
  }

  // ---------- Klubbartikler ----------
  function sideArtikkel(a, i, antall) {
    var d = new Date(a.dato), farge = FARGER[i % 3];
    var bg = a.bilde ? 'background:url(' + JSON.stringify(a.bilde).replace(/"/g, "'") + '),' + BG[farge] : 'background:' + BG[farge];
    return '<section class="slide article" data-g="1"><div class="art"><div class="pic' + (a.bilde ? ' foto' : '') + '" style="' + esc(bg) + '">' +
      '<div class="when">' + d.getDate() + '.<small>' + MK[d.getMonth()] + ' ' + d.getFullYear() + '</small></div><div></div></div>' +
      '<div class="txt"><div class="kick">' + esc(a.kategori) + ' · Nytt fra klubben ' + (i + 1) + ' av ' + antall + '</div><h2>' + esc(a.tittel) + '</h2><p>' + esc(a.ingress) + '</p>' +
      more(a.lenke, 'Les hele saken', 'Skann koden eller gå til andebufotball.no') + '</div></div></section>';
  }

  // ---------- Kretsen ----------
  function sideKretsListe(saker) {
    var h = '';
    for (var i = 0; i < saker.length; i++) h += '<li>' + esc(saker[i].tittel) + '</li>';
    return '<section class="slide article" data-g="2"><div class="art"><div class="pic" style="background:' + BG.blue + '"><div class="nff">NFF<small>Vestfold fotballkrets</small></div><div class="note">Kilde: fotball.no/kretser/vestfold</div></div>' +
      '<div class="txt"><div class="kick">Siste saker · Nytt fra kretsen</div><h2>Siste fra NFF Vestfold</h2><ul class="klist">' + h + '</ul>' +
      more('https://www.fotball.no/kretser/vestfold/', 'Les sakene', 'fotball.no/kretser/vestfold') + '</div></div></section>';
  }
  function sideKrets(k) {
    var body = '';
    if (k.liste) {
      body = '<ul class="cups">';
      for (var i = 0; i < k.liste.length; i++) body += '<li><b>' + esc(k.liste[i][0]) + '</b><div>' + esc(k.liste[i][1]) + '<span>' + esc(k.liste[i][2] || '') + '</span></div></li>';
      body += '</ul>';
    }
    if (k.tekst) body += '<p>' + esc(k.tekst) + '</p>';
    if (k.lenke) body += more(k.lenke, 'Mer fra kretsen', k.lenke.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, ''));
    return '<section class="slide article" data-g="2"><div class="art"><div class="pic" style="background:' + (BG[k.farge] || BG.blue) + '"><div class="nff">' + esc(k.stort) + '<small>' + esc(k.lite) + '</small></div><div class="note">Kilde: fotball.no</div></div>' +
      '<div class="txt"><div class="kick">' + esc(k.stikkord) + ' · Nytt fra kretsen</div><h2>' + esc(k.tittel) + '</h2>' + body + '</div></div></section>';
  }

  // ---------- Kommer ----------
  function sideKommer() {
    var n = DATA.innhold.nesteKamp, b = DATA.innhold.infoBokser || [], t = '';
    for (var i = 0; i < b.length; i++) t += '<div class="tile ' + esc(b[i].farge || '') + '"><h3>' + esc(b[i].tittel) + '</h3><p>' + esc(b[i].tekst) + '</p></div>';
    var m = n && n.dato >= idagISO()
      ? '<div class="lbl">Neste kamp · ' + esc(n.tekst) + '</div><div class="vs">' + esc(n.hjemme) + ' <span>mot</span> ' + esc(n.borte) + '</div><p>' + esc(n.bane) + '</p><p style="color:#c9d6f5;font-size:1.5em;margin-top:1em">' + esc(n.tid || '') + '</p>'
      : '<div class="lbl">Neste kamp</div><div class="vs">Følg med!</div><p>Kampene står på andebufotball.no</p>';
    return '<section class="slide" data-g="3"><h2>Kommer</h2><div class="info"><div class="match">' + m + '</div><div class="tiles">' + t + '</div></div></section>';
  }

  function bygg() {
    var d = DATA, h = sideIdag(), i, a = d.artikler || [], ks = d.innhold.kretsSider || [], idag = idagISO();
    for (i = 0; i < a.length; i++) h += sideArtikkel(a[i], i, a.length);
    if (d.kretsSaker && d.kretsSaker.length) h += sideKretsListe(d.kretsSaker);
    for (i = 0; i < ks.length; i++) if (!ks[i].visTil || ks[i].visTil >= idag) h += sideKrets(ks[i]);
    h += sideKommer();
    $('slides').innerHTML = h;
    slides = document.querySelectorAll('.slide');
    if (window.QRCode) {
      var q = document.querySelectorAll('.qr');
      for (i = 0; i < q.length; i++) new QRCode(q[i], { text: q[i].getAttribute('data-u'), width: 200, height: 200, colorDark: '#1d2330', colorLight: '#ffffff' });
    }
    var o = new Date(d.oppdatert);
    $('upd').innerHTML = 'Oppdatert ' + pad(o.getHours()) + ':' + pad(o.getMinutes());
    $('feil').innerHTML = d.feil && d.feil.length ? esc('Mangler: ' + d.feil.join(' · ')) : '';
    DUR = (d.innhold.sekunderPerSide || 15) * 1000;
    show(Math.min(cur, slides.length - 1), true);
  }

  function hentData() {
    var x = new XMLHttpRequest();
    x.open('GET', 'api/data?t=' + new Date().getTime(), true);
    x.onreadystatechange = function () {
      if (x.readyState !== 4) return;
      if (x.status === 200) { try { DATA = JSON.parse(x.responseText); bygg(); } catch (e) { $('upd').innerHTML = 'Feil i data'; } }
      else if (!DATA) $('upd').innerHTML = 'Får ikke hentet data – prøver igjen';
    };
    x.send();
  }

  function lab(id, navn, g, gg) {
    var n = 0, c = 0;
    for (var k = 0; k < slides.length; k++) if (+slides[k].getAttribute('data-g') === gg) { n++; if (k <= cur) c++; }
    $(id).innerHTML = g === gg && n > 1 ? navn + ' ' + c + '/' + n : navn;
  }
  function show(i, beholdTid) {
    if (!slides.length) return;
    cur = (i + slides.length) % slides.length;
    var g = +slides[cur].getAttribute('data-g');
    for (var k = 0; k < slides.length; k++) slides[k].className = slides[k].className.replace(/ on/g, '') + (k === cur ? ' on' : '');
    for (k = 0; k < tabs.length; k++) tabs[k].className = k === g ? 'on' : '';
    lab('tabk', 'Klubben', g, 1); lab('tabr', 'Kretsen', g, 2);
    $('pg').innerHTML = (cur + 1) + ' / ' + slides.length;
    if (!beholdTid) t0 = new Date().getTime();
  }

  function tick() {
    var d = new Date();
    $('clock').innerHTML = pad(d.getHours()) + ':' + pad(d.getMinutes());
    $('date').innerHTML = DAG[d.getDay()] + ' ' + d.getDate() + '. ' + MND[d.getMonth()];
    var x = $('xmas'), jul = new Date(d.getFullYear(), 11, 24), left = Math.ceil((jul - new Date(d.getFullYear(), d.getMonth(), d.getDate())) / 864e5);
    var jule = d.getMonth() === 11 && left >= 0;
    x.style.display = jule ? '' : 'none';
    x.innerHTML = left > 0 ? left + (left === 1 ? ' dag' : ' dager') + ' til julaften' : 'God jul!';
    var f = document.querySelectorAll('.flake');
    var sno = d < new Date(2027, 2, 1); // snø til og med februar 2027
    for (var k = 0; k < f.length; k++) f[k].style.display = sno ? '' : 'none';
  }

  for (var k = 0; k < tabs.length; k++) (function (k) {
    tabs[k].onclick = function () { for (var j = 0; j < slides.length; j++) if (+slides[j].getAttribute('data-g') === k) { show(j); return; } };
  })(k);
  document.onkeydown = function (e) { e = e || window.event; var c = e.keyCode; if (c === 39) show(cur + 1); if (c === 37) show(cur - 1); };

  tick(); setInterval(tick, 15000);
  hentData(); setInterval(hentData, 5 * 60 * 1000);
  setInterval(function () {
    var p = (new Date().getTime() - t0) / DUR;
    if (p >= 1) { show(cur + 1); p = 0; }
    $('prog').style.width = (p * 100) + '%';
  }, 500);
})();
