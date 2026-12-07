/*
 * cv.js – baut die Druckfassung des Lebenslaufs (cv.html) aus /cv.json.
 *
 * Sprache: ?lang=de oder ?lang=en, sonst die Wahl vom Globus auf der Website (localStorage fiona-lang),
 * sonst die Browsersprache (Deutsch, wenn der Browser Deutsch vor Englisch bevorzugt).
 * Sobald Inhalt und Schriften geladen sind, steht <html data-ready="1">; darauf wartet
 * scripts/build-cv-pdf.mjs, bevor es die Seite als PDF druckt.
 */
(function () {
  'use strict';

  function browserLang() {
    try {
      var ls = navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language];
      for (var i = 0; i < ls.length; i++) {
        var l = String(ls[i] || '').slice(0, 2).toLowerCase();
        if (l === 'de' || l === 'en') return l;
      }
    } catch (e) {}
    return 'en';
  }

  var q =/[?&]lang=(de|en)\b/.exec(location.search);
  var lang = q ? q[1] : null;
  if (!lang) try { var s = localStorage.getItem('fiona-lang'); if (s === 'de' || s === 'en') lang = s; } catch (e) {}
  if (!lang) lang = browserLang();
  var de = lang === 'de';
  document.documentElement.lang = lang;

  // Spalte links: kurze Angaben in Kästen; alle anderen Abschnitte stehen rechts
  var SIDE = ['languages'];

  function loc(v) { return v == null ? '' : typeof v === 'string' ? v : (de ? v.de : v.en) || v.en || ''; }

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }

  function add(parent) {
    for (var i = 1; i < arguments.length; i++) if (arguments[i]) parent.appendChild(arguments[i]);
    return parent;
  }

  function link(url, text) {
    var a = el('a', null, text);
    a.href = url;
    return a;
  }

  // Kasten links mit Überschrift und Zeilen „Begriff – Wert“
  function sideBox(title, rows) {
    var wrap = el('section');
    var dl = el('dl', 'box');
    rows.forEach(function (r) {
      var d = el('div', 'kv');
      var dd = el('dd');
      if (r[1] && r[1].nodeType) dd.appendChild(r[1]); else dd.textContent = r[1];
      add(dl, add(d, el('dt', null, r[0]), dd));
    });
    return add(wrap, el('h2', 'label', title), dl);
  }

  function render(cv) {
    var root = document.getElementById('cv');
    root.textContent = '';
    document.title = cv.name + ' — ' + (de ? 'Lebenslauf' : 'CV');

    // Kopf (ohne Foto): Rolle in Zeilen untereinander statt mit Trennpunkt
    var role = el('p', 'role');
    [].concat(loc(cv.role)).forEach(function (line, i) {
      if (i) role.appendChild(el('br'));
      role.appendChild(document.createTextNode(line));
    });
    add(root, add(el('header', 'head'),
      el('p', 'kicker', de ? 'Lebenslauf' : 'Curriculum vitae'),
      el('h1', 'name', cv.name),
      role));
    add(root, el('div', 'rule'));

    var side = el('aside', 'side'), main = el('div', 'main');

    (cv.sections || []).forEach(function (s) {
      if (SIDE.indexOf(s.id) >= 0) {
        side.appendChild(sideBox(loc(s.title), (s.items || []).map(function (it) { return [loc(it.when), loc(it.what)]; })));
        return;
      }
      var sec = add(el('section'), el('h2', 'title', loc(s.title)));
      (s.items || []).forEach(function (it) {
        add(sec, add(el('div', 'row'), el('div', 'when', loc(it.when)), el('div', 'what', loc(it.what))));
      });
      main.appendChild(sec);
    });

    // Tech & Tools unter die Sprachen
    if (cv.skills && cv.skills.length) {
      var box = el('div', 'box');
      cv.skills.forEach(function (g) {
        var p = el('p', 'skill');
        p.style.margin = '0';
        add(p, el('b', null, loc(g.title)), document.createTextNode((g.items || []).join(', ')));
        box.appendChild(p);
      });
      var tools = add(el('section'), el('h2', 'label', 'Tech & Tools'), box);
      var last = side.lastChild;
      side.insertBefore(tools, side.childNodes.length > 1 ? last : null);
    }

    add(root, add(el('div', 'body'), side, main));

    // Kontakt in der Fußzeile wie im Bewerbungs-Lebenslauf, aber nur, was ohnehin öffentlich ist
    var foot = el('footer', 'foot');
    var items = [link('mailto:' + cv.email, cv.email)];
    if (cv.website) items.push(link('https://' + cv.website, cv.website));
    (cv.links || []).forEach(function (l) { items.push(link(l.url, l.text)); });
    items.forEach(function (n) { var s = el('span'); s.appendChild(n); foot.appendChild(s); });
    root.appendChild(foot);
  }

  function ready() { document.documentElement.setAttribute('data-ready', '1'); }

  fetch('/cv.json')
    .then(function (r) { if (!r.ok) throw new Error('cv.json ' + r.status); return r.json(); })
    .then(render)
    .then(function () { return document.fonts ? document.fonts.ready : null; })
    .then(ready)
    .catch(function (err) {
      var root = document.getElementById('cv');
      root.textContent = '';
      root.appendChild(el('p', 'err', de ? 'Der Lebenslauf konnte nicht geladen werden.' : 'The CV could not be loaded.'));
      document.documentElement.setAttribute('data-ready', 'error');
      if (window.console) console.error(err);
    });
})();
