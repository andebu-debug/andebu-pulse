// Henter alt Andebu Pulse viser, og sender det til skjermen som JSON.
// Kalles fra index.html hvert 5. minutt. Vercel tar vare på svaret i 5 minutter.

const innhold = require('../innhold.json');

const FEED = 'https://andebufotball.no/feed/';
const BANE = 'https://banekalender-jet.vercel.app/api/uke';
const KRETS = 'https://www.fotball.no/kretser/vestfold/';
const UA = { 'User-Agent': 'Mozilla/5.0 (Andebu Pulse infoskjerm; andebufotball.no)' };

function hent(url, ms) {
  const c = new AbortController();
  const t = setTimeout(() => c.abort(), ms || 8000);
  return fetch(url, { headers: UA, signal: c.signal }).finally(() => clearTimeout(t));
}

function entities(s) {
  return String(s || '')
    .replace(/&#(\d+);/g, (m, n) => String.fromCharCode(+n))
    .replace(/&#x([0-9a-f]+);/gi, (m, n) => String.fromCharCode(parseInt(n, 16)))
    .replace(/&(aring|Aring|oslash|Oslash|aelig|AElig|auml|Auml|ouml|Ouml|uuml|eacute|laquo|raquo|lsquo|rsquo|ldquo|rdquo);/g, (m, n) => ({ aring: 'å', Aring: 'Å', oslash: 'ø', Oslash: 'Ø', aelig: 'æ', AElig: 'Æ', auml: 'ä', Auml: 'Ä', ouml: 'ö', Ouml: 'Ö', uuml: 'ü', eacute: 'é', laquo: '«', raquo: '»', lsquo: '‘', rsquo: '’', ldquo: '“', rdquo: '”' })[n])
    .replace(/&nbsp;/g, ' ').replace(/&hellip;/g, '…').replace(/&ndash;/g, '–').replace(/&mdash;/g, '—')
    .replace(/&quot;/g, '"').replace(/&#039;|&apos;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&');
}
function cdata(s) { return String(s || '').replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1'); }
function tekst(html) { return entities(cdata(html).replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim(); }
function tag(xml, name) {
  const m = xml.match(new RegExp('<' + name + '[^>]*>([\\s\\S]*?)</' + name + '>'));
  return m ? m[1] : '';
}
function kort(s, max) {
  if (s.length <= max) return s;
  const cut = s.slice(0, max);
  return cut.slice(0, cut.lastIndexOf(' ')) + ' …';
}

// ---------- Artikler fra andebufotball.no ----------
async function artikler() {
  const r = await hent(FEED);
  if (!r.ok) throw new Error('feed ' + r.status);
  const xml = await r.text();
  const items = xml.split('<item>').slice(1).map(x => x.split('</item>')[0]);
  const skjul = (innhold.skjulArtiklerSomInneholder || []).map(s => s.toLowerCase());
  const hopp = innhold.hoppOverBilder || [];
  const ut = [];
  for (const it of items) {
    const tittel = tekst(tag(it, 'title'));
    if (skjul.some(s => tittel.toLowerCase().includes(s))) continue;
    const content = cdata(tag(it, 'content:encoded'));
    let bilde = '';
    const re = /<img[^>]+src="([^"]+)"/g; let m;
    while ((m = re.exec(content))) { if (!hopp.some(h => m[1].includes(h))) { bilde = m[1]; break; } }
    let ingress = tekst(tag(it, 'description'))
      .replace(/The post .* appeared first on .*$/i, '')
      .replace(/Innlegget .* dukket først opp på .*$/i, '')
      .replace(/\[…\]|\[\.\.\.\]/g, '').trim();
    if (ingress.length < 60) ingress = tekst(content);
    ingress = kort(ingress, 420);
    ut.push({
      tittel,
      lenke: tekst(tag(it, 'link')),
      dato: new Date(tekst(tag(it, 'pubDate'))).toISOString(),
      kategori: tekst(tag(it, 'category')) || 'Nytt fra klubben',
      ingress,
      bilde
    });
    if (ut.length >= (innhold.antallArtikler || 5)) break;
  }
  return ut;
}

// ---------- Dagens økter og kamper fra banekalenderen (SB2) ----------
// Banekalenderen sitt svar-format er ikke kjent herfra, så vi leter etter felt med vanlige navn.
function finnFelt(o, re) {
  for (const k of Object.keys(o)) if (re.test(k) && o[k] != null && typeof o[k] !== 'object') return String(o[k]);
  return '';
}
function alleObjekter(x, ut) {
  if (Array.isArray(x)) x.forEach(v => alleObjekter(v, ut));
  else if (x && typeof x === 'object') {
    const harTid = Object.keys(x).some(k => /start|fra|from|tid|time/i.test(k));
    if (harTid) ut.push(x);
    Object.values(x).forEach(v => { if (v && typeof v === 'object') alleObjekter(v, ut); });
  }
  return ut;
}
function klokke(s) { const m = String(s).match(/(\d{1,2})[:.](\d{2})/); return m ? (m[1].length < 2 ? '0' : '') + m[1] + ':' + m[2] : ''; }
function erIdag(o, iso, nor) {
  const d = finnFelt(o, /dato|date|dag|day/i) + ' ' + finnFelt(o, /start|fra|from/i);
  return d.includes(iso) || d.includes(nor);
}
async function iDag() {
  const r = await hent(BANE);
  if (!r.ok) throw new Error('banekalender ' + r.status);
  const data = await r.json();
  const n = new Date(new Date().toLocaleString('en-US', { timeZone: 'Europe/Oslo' }));
  const iso = n.getFullYear() + '-' + String(n.getMonth() + 1).padStart(2, '0') + '-' + String(n.getDate()).padStart(2, '0');
  const nor = String(n.getDate()).padStart(2, '0') + '.' + String(n.getMonth() + 1).padStart(2, '0');
  const okter = alleObjekter(data, [])
    .filter(o => erIdag(o, iso, nor))
    .map(o => {
      const lag = finnFelt(o, /^lag$|team|navn|tittel|title|summary|aktivitet/i);
      const type = finnFelt(o, /type|kind|kategori/i);
      return {
        fra: klokke(finnFelt(o, /start|fra|from|tid|time/i)),
        til: klokke(finnFelt(o, /slutt|til$|^to$|end/i)),
        lag,
        bane: finnFelt(o, /bane|anlegg|pitch|sted|location|arena/i),
        kamp: /kamp|match/i.test(type) || /\s[-–]\s/.test(lag)
      };
    })
    .filter(o => o.fra && o.lag)
    .sort((a, b) => a.fra.localeCompare(b.fra));
  return okter;
}

// ---------- Siste saker fra NFF Vestfold ----------
async function krets() {
  const r = await hent(KRETS);
  if (!r.ok) throw new Error('fotball.no ' + r.status);
  const html = await r.text();
  const re = /<a[^>]+href="((?:https:\/\/www\.fotball\.no)?\/kretser\/vestfold\/[^"#?]+)"[^>]*>([\s\S]*?)<\/a>/g;
  const sett = new Set(); const ut = []; let m;
  while ((m = re.exec(html)) && ut.length < 5) {
    const t = tekst(m[2]);
    const url = m[1].startsWith('http') ? m[1] : 'https://www.fotball.no' + m[1];
    if (t.length < 25 || t.length > 160 || sett.has(url)) continue;
    sett.add(url); ut.push({ tittel: t, lenke: url });
  }
  return ut;
}

module.exports = async (req, res) => {
  const [a, d, k] = await Promise.allSettled([artikler(), iDag(), krets()]);
  const svar = {
    oppdatert: new Date().toISOString(),
    artikler: a.status === 'fulfilled' ? a.value : [],
    iDag: d.status === 'fulfilled' ? d.value : null,
    kretsSaker: k.status === 'fulfilled' ? k.value : [],
    innhold,
    feil: [a, d, k].map((x, i) => x.status === 'rejected' ? ['artikler', 'banekalender', 'krets'][i] + ': ' + x.reason.message : null).filter(Boolean)
  };
  res.setHeader('Cache-Control', 's-maxage=300, stale-while-revalidate=600');
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.status(200).send(JSON.stringify(svar));
};
