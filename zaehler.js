/* Eigenhand: zählt Besuche und Klicks. Ohne Cookies, ohne Namen, ohne Eingaben aus Formularen. */
(function(){
  "use strict";
  var ZIEL = window.EH_ZAEHLER || "https://mljsvtgzbkvqcnxcrdir.supabase.co/functions/v1/zaehler";
  window.ehZaehl = function(){};
  if (!window.EH_ZAEHLER && !/(^|\.)eigenhand\.ch$/.test(location.hostname)) return;
  var par = new URLSearchParams(location.search);
  try {
    if (par.has("nicht-zaehlen")) localStorage.setItem("eh_nicht_zaehlen", "1");
    if (localStorage.getItem("eh_nicht_zaehlen")) return;
  } catch (e) {}
  if (navigator.webdriver && !window.EH_ZAEHLER) return;
  if (navigator.doNotTrack === "1" || navigator.globalPrivacyControl) return;

  var id = Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
  var seite = document.documentElement.hasAttribute("data-404") ? "404" : (location.pathname.replace(/^\/|\.html$/g, "") || "index");
  function sende(o){
    o.v = id; o.s = seite;
    var t = JSON.stringify(o);
    try { if (navigator.sendBeacon && navigator.sendBeacon(ZIEL, new Blob([t], { type: "text/plain" }))) return; } catch (e) {}
    try { fetch(ZIEL, { method: "POST", body: t, keepalive: true, headers: { "Content-Type": "text/plain" } }).catch(function(){}); } catch (e) {}
  }

  /* Woher */
  var von = par.get("von") || par.get("utm_source") || "";
  if (!par.get("von") && von && /cpc|paid|ads|anzeige/i.test(par.get("utm_medium") || "")) von += "-anzeige";
  if (!von && par.has("gclid")) von = "google-anzeige";
  var ref = ""; try { ref = document.referrer ? new URL(document.referrer).hostname : ""; } catch (e) {}
  if (!von && !ref && par.has("fbclid")) von = "facebook";
  sende({ a: "seite", q: von, r: ref });

  /* In welchem Abschnitt */
  function kurz(s, n){ return (s || "").replace(/\s+/g, " ").trim().slice(0, n); }
  function titel(el){ var h = el.matches("h1,h2") ? el : el.querySelector("h1,h2,h3,legend"); return h ? kurz(h.innerText || h.textContent, 80) : ""; }
  function wo(el){
    if (el.closest("header")) return "Menü oben";
    if (el.closest("footer")) return "Fusszeile";
    if (el.closest(".leiste")) return "Leiste unten auf dem Handy";
    if (el.closest(".wa-fab")) return "Runder WhatsApp-Knopf";
    for (var x = el.parentElement; x && x !== document.body; x = x.parentElement) {
      if (/^(SECTION|NAV|FORM|DIALOG)$/.test(x.tagName) || x.getAttribute("role") === "dialog" || x.classList.contains("kopf") || x.classList.contains("rk")) { var t = titel(x); if (t) return t; }
    }
    return "";
  }

  /* Klicks */
  var schon = {};
  document.addEventListener("click", function(e){
    var el = e.target.closest && e.target.closest("a[href],button,summary,[role=button],video");
    if (!el) return;
    var h = el.getAttribute("href") || "", ziel = "Knopf", was;
    if (el.tagName === "VIDEO") { was = "Video"; ziel = "Video"; }
    else {
      was = kurz(el.getAttribute("aria-label"), 60);
      if (!was) { var c = el.cloneNode(true); Array.prototype.forEach.call(c.querySelectorAll("small,svg,img"), function(n){ n.remove(); }); was = kurz(c.textContent, 60); }
      if (!was) { var im = el.querySelector("img[alt]"); was = im ? kurz(im.alt, 60) : ""; }
    }
    if (el.tagName === "SUMMARY") ziel = "aufgeklappt";
    if (/wa\.me|api\.whatsapp/.test(h)) ziel = "WhatsApp";
    else if (/^tel:/.test(h)) ziel = "Telefon";
    else if (/^mailto:/.test(h)) { ziel = "E-Mail"; was = "E-Mail-Adresse"; }
    else if (/^#/.test(h)) ziel = "Sprung auf der Seite";
    else if (h) { try { var u = new URL(h, location.href); ziel = u.hostname === location.hostname ? (u.pathname.replace(/^\/|\.html$/g, "") || "index") : u.hostname.replace(/^www\./, ""); } catch (x) {} }
    if (!was) return;
    var k = was + ziel; schon[k] = (schon[k] || 0) + 1; if (schon[k] > 3) return;
    sende({ a: "klick", w: was, z: ziel, b: wo(el) });
  }, true);

  /* Formulare: nur dass begonnen oder gesendet wurde, nie was drinsteht */
  var begonnen = {};
  document.addEventListener("input", function(e){
    var f = e.target.closest && e.target.closest("form"); if (!f) return;
    var n = f.getAttribute("data-zaehl") || titel(f) || wo(f) || "Formular";
    if (begonnen[n]) return; begonnen[n] = 1;
    sende({ a: "aktion", w: "Begonnen: " + kurz(n, 55), b: wo(f) });
  }, true);
  var getan = {};
  window.ehZaehl = function(w, z){ if (getan[w]) return; getan[w] = 1; sende({ a: "aktion", w: w, z: z || null }); };

  /* Wie weit gelesen und wie lange */
  var gesehen = [], tief = 0, aktiv = 0, seit = document.hidden ? 0 : Date.now(), malen = 0;
  function mess(){
    var d = document.documentElement, voll = d.scrollHeight; if (voll > 0) tief = Math.max(tief, Math.min(100, Math.round((window.pageYOffset + window.innerHeight) / voll * 100)));
  }
  window.addEventListener("scroll", function(){ if (!malen) { malen = 1; setTimeout(function(){ malen = 0; mess(); }, 250); } }, { passive: true });
  function beobachte(){
    mess();
    if (!("IntersectionObserver" in window)) return;
    var uhr = new Map(), io = new IntersectionObserver(function(l){ l.forEach(function(x){
      if (x.isIntersecting) uhr.set(x.target, setTimeout(function(){ var t = titel(x.target); if (t && gesehen.indexOf(t) < 0 && gesehen.length < 30) gesehen.push(t); io.unobserve(x.target); }, 800));
      else { clearTimeout(uhr.get(x.target)); uhr.delete(x.target); }
    }); }, { rootMargin: "0px 0px -35% 0px" });
    function finde(q){ return Array.prototype.filter.call(document.querySelectorAll(q), function(s){ return titel(s) && !s.closest("[hidden],.hidden,.modalbg,[role=dialog],footer"); }); }
    var teile = finde(".kopf,section,nav.grund"); if (teile.length < 4) teile = finde("h1,h2");
    teile.forEach(function(s){ io.observe(s); });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", beobachte); else beobachte();
  /* Lebenszeichen, solange die Seite offen und sichtbar ist (für «Jetzt live») */
  var pulse = 0, zuletzt = Date.now();
  ["scroll","click","keydown","touchstart","mousemove"].forEach(function(n){ window.addEventListener(n, function(){ zuletzt = Date.now(); }, { passive: true }); });
  function puls(){
    if (document.hidden || pulse >= 25 || Date.now() - zuletzt > 180000) return;
    pulse++; sende({ a: "ende", p: 1, t: tief, d: Math.round((aktiv + (seit ? Date.now() - seit : 0)) / 1000), g: gesehen });
  }
  setInterval(puls, 40000);
  var enden = 0;
  function ende(){
    if (seit) { aktiv += Date.now() - seit; seit = 0; }
    if (enden++ > 5) return;
    sende({ a: "ende", t: tief, d: Math.round(aktiv / 1000), g: gesehen });
  }
  document.addEventListener("visibilitychange", function(){ if (document.hidden) { if (seit) ende(); } else { seit = zuletzt = Date.now(); puls(); } });
  window.addEventListener("pagehide", function(){ if (seit) ende(); });
})();
