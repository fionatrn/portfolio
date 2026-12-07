/*
 * paper.js – das Design der Seite: Farben, Schriften und gemeinsame Styles für Work, About und Imprint.
 *
 * Elegant-modern auf ungestrichenem Papier: Greige-Grund mit Körnung, ein Horizont-Verlauf
 * aus Oliv, Beerenrot und Nebelblau nach den Maison-Noyer-Drucken, Weinrot als Schrift- und
 * Akzentfarbe, Büroklammer und mattes Pergament. Navigation als schlichte Wörter ohne Pille.
 * Große Überschriften in Pinyon Script, Titel in Tenor Sans, Text in Inter.
 */
(function () {
  'use strict';

  var c = {
    wine: '#6C143B',      // Überschriften, aktive Elemente
    olive: '#4C6D35',     // Fläche mit weißer Schrift (5.9:1)
    lime: '#BFD485',
    pink: '#FFCCDA',
    ground: '#ECE8E1',    // Greige
    paper: '#FAF8F4',     // Blatt, weiß-beige
    sand: '#E3DED5',      // zweite Papierlage
    ink: '#2A2125',       // Fließtext (14:1 auf Papier)
    muted: '#62575B',     // Nebentext (6.6:1 auf Papier)
    oliveInk: '#2E4520',  // Schrift auf Lime (7.6:1)
    // Maison-Noyer-Töne: Walnuss und Nebelblau
    walnut: '#5B2E1F',
    mist: '#AEBBC1',
    line: 'rgba(42,33,37,0.12)'
  };

  // Drei Ebenen: hero – die großen Überschriften (Hallo, Kontakt, Projekttitel, Imprint) in Pinyon
  // Script; display – kleinere Titel (Reiter, Etikett, Zwischenüberschriften) in Tenor Sans,
  // serifenlos und edel; text – Fließtext in Inter
  var f = {
    display: '"Tenor Sans", Inter, sans-serif',
    hero: '"Pinyon Script", cursive',
    text: 'Inter, sans-serif'
  };

  var ease = 'cubic-bezier(0.23, 1, 0.32, 1)';
  var shadow = '0 1px 2px rgba(60,40,45,0.08), 0 10px 30px rgba(60,40,45,0.10)';
  var lift = '0 2px 4px rgba(60,40,45,0.10), 0 24px 50px rgba(60,40,45,0.16)';
  // Der Verlauf der Identität: Oliv → Lime → Rosa
  var bloom = 'linear-gradient(180deg, ' + c.olive + ' 0%, #8FA85C 30%, ' + c.lime + ' 55%, #F4D3C8 80%, ' + c.pink + ' 100%)';

  // Horizont für Work und About, nach den Maison-Noyer-Drucken: Moos-Oliv, ein breites Feld in dunklem
  // Beerenrot (#5B1132), Nebelblau und unten wieder ins Greige. Zwischen den Ankerfarben liegen weich
  // (smoothstep) gerechnete Zwischenstufen, damit an den Ankern keine Knicke und keine sichtbaren Bänder entstehen.
  function smoothGradient(stops, steps) {
    var out = [];
    for (var i = 0; i < stops.length - 1; i++) {
      var a = stops[i], b = stops[i + 1];
      for (var k = 0; k < steps; k++) {
        var t = k / steps, s = t * t * (3 - 2 * t), col = [];
        for (var j = 0; j < 4; j++) col.push(a[1][j] + (b[1][j] - a[1][j]) * s);
        out.push('rgba(' + Math.round(col[0]) + ',' + Math.round(col[1]) + ',' + Math.round(col[2]) + ',' + col[3].toFixed(3) + ') ' + (a[0] + (b[0] - a[0]) * t).toFixed(2) + '%');
      }
    }
    var z = stops[stops.length - 1];
    out.push('rgba(' + z[1].join(',') + ') ' + z[0] + '%');
    return 'linear-gradient(180deg, ' + out.join(', ') + ')';
  }
  // Beginnt oben schon im Oliv und geht über die ganze Seite
  var OLIVE = [110, 107, 36, 1], BERRY = [91, 17, 50, 1], MIST = [150, 166, 176, 1], GREIGE = [236, 232, 225, 1];
  var horizon = smoothGradient([[0, OLIVE], [8, OLIVE], [40, BERRY], [56, BERRY], [80, MIST], [100, GREIGE]], 8);
  // Tablet hochkant (iPad): Das Fenster ist höher als breit, das Projekt-Label sitzt dadurch weiter oben (bei 64–78 % der Höhe)
  // und läge sonst im Übergang vom Beerenrot ins Blau. Deshalb alles etwas höher und ein breiteres Feld Nebelblau,
  // damit das weinrote Label genug Kontrast hat.
  var horizonTall = smoothGradient([[0, OLIVE], [7, OLIVE], [36, BERRY], [50, BERRY], [66, MIST], [86, MIST], [100, GREIGE]], 8);

  // Eigene Scrollleiste für alle inneren Scrollbereiche: Projektansicht (Dialog) und die Mappe auf About.
  // sb('::x', '::y', '{…}') ergibt '[role=dialog]::x,[data-sheet]::x,[role=dialog]::y,[data-sheet]::y{…}'.
  // sb('::x{…}') ergibt '[role=dialog]::x,[data-sheet]::x{…}': was vor der Klammer steht, ist ein Selektorteil,
  // sonst landeten Regeln wie width:16px auf dem Dialog selbst statt auf seiner Leiste.
  var SCROLLERS = ['[role=dialog]', '[data-sheet]'];
  function sb() {
    var parts = [].slice.call(arguments), body = parts.pop(), i = body.indexOf('{');
    if (i > 0) { parts.push(body.slice(0, i)); body = body.slice(i); }
    if (!parts.length) parts = [''];
    var sel = [];
    parts.forEach(function (p) { SCROLLERS.forEach(function (s) { sel.push(s + p); }); });
    return sel.join(',') + body;
  }

  var CSS = '::selection{background:' + c.pink + ';color:' + c.wine + '}' +
    ':focus-visible{outline:2px solid ' + c.wine + '!important;outline-offset:3px!important}' +
    'html{scrollbar-color:' + c.muted + ' ' + c.ground + '}' +
    // Projektansicht und Mappe auf About: schmale Leiste ohne Pfeile, die Spur hält Abstand zu den runden Ecken.
    // scrollbar-color muss hier auf auto, sonst ignoriert Chrome die ::-webkit-scrollbar-Regeln.
    sb('{scrollbar-color:auto}') +
    // Leiste 15px breit, sichtbarer Griff 9px, mindestens 48px hoch; am Handy 11px (Griff 5px).
    // Griff im Braungrau mit 80 % Deckkraft, also heller als Nebentext; beim Hover/Ziehen der volle Nebentext-Ton.
    sb('::-webkit-scrollbar{width:15px}') +
    '@media (max-width:759px){' + sb('::-webkit-scrollbar{width:11px}') + '}' +
    sb('::-webkit-scrollbar-button{display:none;width:0;height:0}') +
    sb('::-webkit-scrollbar-track{background:transparent;margin:24px 0}') +
    sb('::-webkit-scrollbar-thumb{min-height:48px;background:rgba(122,110,114,0.8);background-clip:padding-box;border:3px solid transparent;border-radius:999px}') +
    sb('::-webkit-scrollbar-thumb:hover', '::-webkit-scrollbar-thumb:active', '{background:' + c.muted + ';background-clip:padding-box}') +
    '@supports not selector(::-webkit-scrollbar){' + sb('{scrollbar-width:auto;scrollbar-color:rgba(122,110,114,0.8) transparent}') +
      '@media (max-width:759px){' + sb('{scrollbar-width:thin}') + '}}' +
    // "Next project": beim Hover läuft unter dem Text eine feine Linie von links ein und nach rechts wieder aus.
    // .ulink trägt die Linie, .ulinkHost (der Button) löst sie aus; --ul-b: Abstand unter dem Text.
    '.ulink{position:relative}' +
    '.ulink::after{content:"";position:absolute;left:0;right:0;bottom:var(--ul-b,-6px);height:1px;background:currentColor;pointer-events:none;' +
      'transform:scaleX(0);transform-origin:right center;transition:transform 280ms ' + ease + '}' +
    '.ulinkHost:focus-visible .ulink::after{transform:scaleX(1);transform-origin:left center}' +
    '@media (hover:hover) and (pointer:fine){.ulinkHost:hover .ulink::after{transform:scaleX(1);transform-origin:left center}}' +
    '@media (prefers-reduced-motion:reduce){.ulink::after{transition:opacity 200ms ease;transform:none;opacity:0}' +
      '.ulinkHost:hover .ulink::after,.ulinkHost:focus-visible .ulink::after{opacity:1}}';
  var styled = false;

  var P = {
    c: c, f: f, ease: ease, shadow: shadow, lift: lift, bloom: bloom, horizon: horizon, horizonTall: horizonTall,

    // Globale Regeln (Auswahl, Fokus, Scrollleisten) einmal pro Seite einhängen
    mark: function () {
      try {
        if (!styled) { var s = document.createElement('style'); s.textContent = CSS; document.head.appendChild(s); styled = true; }
      } catch (e) {}
    },

    rootBg: c.ground,
    // Papierkörnung über dem Greige
    grain: 'position: absolute; inset: 0; width: 100%; height: 100%; opacity: 0.22; mix-blend-mode: multiply; pointer-events: none',

    // ink: Logo und Icons in Weinrot
    t: { bg: c.ground, ink: c.wine, muted: c.muted, photo: 'linear-gradient(180deg, #DDD6CB 0%, #C9C0B3 100%)' },

    // Mattes Pergament
    vellum: 'background: rgba(250,248,244,0.68); border: 1px solid rgba(255,255,255,0.6); backdrop-filter: blur(12px); -webkit-backdrop-filter: blur(12px); box-shadow: 0 1px 2px rgba(60,40,45,0.08)',
    // Kleine Versal-Zeile (Feingedrucktes), nur für Metadaten
    fine: 'font: 500 12px/1.4 ' + f.text + '; letter-spacing: 0.12em; text-transform: uppercase',

    button: 'display: inline-flex; align-items: center; justify-content: center; align-self: flex-start; min-height: 48px; padding: 0 26px; border: 0; border-radius: 999px; background: ' + c.wine + '; color: ' + c.pink + '; font: 500 15px/1 ' + f.text,

    // Büroklammer (SVG im Template, viewBox 0 0 28 74)
    clip: function (pos, h, rot) { return 'position: absolute; z-index: 4; ' + pos + '; width: auto; height: ' + (h || 64) + 'px; rotate: ' + (rot || 0) + 'deg; pointer-events: none; filter: drop-shadow(1px 2px 1.5px rgba(60,40,45,0.25))'; },

    // Tech-Tags: Papierfarben nach Kategorie
    tag: function (k) {
      var m = { mint: [c.lime, c.oliveInk], blue: ['#D3DCE0', c.ink], orange: [c.pink, c.wine], pink: [c.pink, c.wine], lilac: [c.sand, c.ink], yellow: [c.lime, c.oliveInk] }[k] || [c.sand, c.ink];
      return 'cursor: default; user-select: none; -webkit-user-select: none; position: relative; overflow: hidden; display: inline-flex; align-items: center; min-height: 28px; padding: 0 12px; border-radius: 999px; background: ' + m[0] + '; color: ' + m[1] + '; font: 500 13px/1 ' + f.text;
    },

    // Schlichte Navigation: zwei Wörter ohne Pille und Rahmen, das aktuelle mit feiner Linie darunter,
    // das andere gedämpft. ink 'light' für Kopfzeilen auf dem dunklen Oliv (Work, About), 'walnut' auf
    // hellem Grund (Imprint). Die Tab-Leiste am Handy liegt unten auf hellem Grund und ist immer in Walnuss.
    ui: function (ink) {
      var col = ink === 'light' ? c.paper : c.walnut;
      // Mindesthöhe 44px bleibt als Trefferfläche, sichtbar ist nur das Wort.
      // Tenor Sans wie die Titel; das gedämpfte Wort bei 0.75 bleibt auf dem Oliv lesbar
      var word = 'display: inline-flex; align-items: center; flex: none; min-height: 44px; padding: 0; border: 0; border-radius: 0; cursor: pointer; background: transparent; color: ' + col + '; font: 400 18px/1 ' + f.display + '; letter-spacing: 0.06em; transition: opacity 160ms ' + ease;
      var tab = 'display: inline-flex; align-items: center; justify-content: center; flex: 1; min-height: 44px; padding: 0 8px; border: 0; border-radius: 999px; font: 400 15px/1 ' + f.text + '; letter-spacing: 0.02em; color: ' + c.walnut;
      return {
        nav: 'display: flex; gap: 36px; padding: 0',
        pill: word + '; opacity: 0.75',
        pillActive: word + '; opacity: 1; background: linear-gradient(currentColor, currentColor) no-repeat left bottom 7px / 100% 1px',
        // Icon-Button (Schließen-X der Projektansicht): flach, ohne Fläche und Schatten
        iconBtn: 'display: inline-flex; align-items: center; justify-content: center; flex: none; width: 44px; height: 44px; padding: 0; border: 0; border-radius: 999px; cursor: pointer; background: transparent',
        iconW: '1.3',
        tabBar: 'position: fixed; z-index: 30; left: 16px; right: 16px; bottom: calc(env(safe-area-inset-bottom, 0px) + 24px); display: flex; justify-content: space-between; gap: 4px; padding: 3px; border: 1px solid ' + c.walnut + '; border-radius: 999px; background: rgba(236,232,225,0.35); backdrop-filter: blur(10px); -webkit-backdrop-filter: blur(10px)',
        tabBtn: tab,
        tabBtnActive: tab + '; background: rgba(91,46,31,0.12)',
        ink: col,
        // Sprachwahl rechts in der Kopfzeile: Globus und Sprachkürzel, flach wie die Navigation
        langBtn: 'display: inline-flex; align-items: center; justify-content: center; justify-self: end; flex: none; gap: 8px; min-width: 44px; min-height: 44px; padding: 0 2px; border: 0; border-radius: 0; cursor: pointer; background: transparent; color: ' + col + '; font: 400 16px/1 ' + f.display + '; letter-spacing: 0.08em'
      };
    }
  };

  // Sprache: ohne eigene Wahl folgt die Seite der Browsersprache (Deutsch, wenn der Browser Deutsch vor
  // Englisch bevorzugt, sonst Englisch); wer am Globus wählt, bekommt das beim nächsten Besuch wieder
  // (gespeichert unter "fiona-lang"). Jede Seite übersetzt ihre Texte selbst (siehe tx in renderVals);
  // ein Wechsel meldet sich per Ereignis "fiona-lang", damit auch die eingebettete About-Seite am Handy mitzieht.
  var LANG_KEY = 'fiona-lang', cur = null;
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
  P.lang = function () {
    if (cur) return cur;
    var s = null;
    try { s = window.localStorage.getItem(LANG_KEY); } catch (e) {}
    return s === 'de' || s === 'en' ? s : browserLang();
  };
  // <html lang> sofort richtig setzen (paper.js läuft im <head>), bevor die Seite rendert: sonst sieht Chrome
  // zuerst lang="en" und bietet einem deutschen Browser die Übersetzung an.
  try { document.documentElement.lang = P.lang(); } catch (e) {}
  P.saveLang = function (l) {
    cur = l;
    try { window.localStorage.setItem(LANG_KEY, l); } catch (e) {}
    try { window.dispatchEvent(new CustomEvent('fiona-lang')); } catch (e) {}
  };
  // Aktuelle Sprache für eine Seiten-Komponente; meldet sie einmalig für Sprachwechsel an und setzt <html lang>.
  P.useLang = function (comp) {
    if (!comp._langL && typeof window !== 'undefined') {
      comp._langL = function () { comp.setState({ lang: P.lang() }); };
      try { window.addEventListener('fiona-lang', comp._langL); } catch (e) {}
    }
    var l = comp.state.lang || P.lang();
    try { document.documentElement.lang = l; } catch (e) {}
    return l;
  };
  // Wörter, die auf allen Seiten vorkommen (Navigation, Footer).
  // about1/about2: der Navigationspunkt in zwei Teilen. Tenor Sans hat sehr kleine, eng stehende Umlautpunkte,
  // deshalb kommt das Ü von „Über mich“ aus Inter (about1Style), der Rest des Worts bleibt in Tenor Sans.
  P.words = function (de) {
    return de
      ? { work: 'Projekte', about: 'Über mich', about1: 'Ü', about2: 'ber mich', about1Style: 'font-family: ' + f.text, home: 'fiona – Startseite', mainNav: 'Hauptnavigation', imprint: 'Impressum', privacy: 'Datenschutz' }
      : { work: 'Work', about: 'About', about1: 'A', about2: 'bout', about1Style: '', home: 'fiona – home', mainNav: 'Main navigation', imprint: 'Imprint', privacy: 'Privacy' };
  };
  // Werte für den Sprach-Button einer Seite (comp: die Seiten-Komponente, O: PAPER.ui(...))
  P.langUi = function (comp, O, mob) {
    var l = P.useLang(comp), de = l === 'de';
    return {
      langCode: de ? 'DE' : 'EN',
      langLabel: de ? 'Sprache: Deutsch. Auf Englisch umstellen' : 'Language: English. Switch to German',
      toggleLang: function () { var nx = de ? 'en' : 'de'; P.saveLang(nx); comp.setState({ lang: nx }); },
      // Globus am Desktop so groß wie das Schließen-X der Projektansicht (32px), am Handy 22px
      langBtn: O.langBtn, langInk: O.ink, langW: O.iconW, langSize: mob ? 22 : 32,
      // Die Versalien stehen rechnerisch schon mittig zum Globus, wirken neben der runden Form aber zu hoch:
      // eine sechzehntel Schriftgröße (1px bei 16px) tiefer sitzen sie optisch auf seiner Äquatorlinie
      langText: 'position: relative; top: 0.0625em'
    };
  };

  window.PAPER = P;
})();
