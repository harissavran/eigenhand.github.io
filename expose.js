/* Eigenhand – Live-Exposé.
   Baut aus wenigen Angaben Titel, Eckdaten und Beschreibung. Es steht nur drin,
   was der Kunde angegeben hat. Nichts wird dazuerfunden. */
"use strict";
var EXPOSE = (function(){
  function esc(s){ return (s == null ? "" : String(s)).replace(/[&<>"]/g, function(c){ return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]; }); }
  function zi(v){ var n = parseFloat(String(v || "").replace(",", ".")); return n >= 1 ? String(n).replace(".", ",") : ""; }
  function istHaus(a){ return /haus/i.test(a || "") && !/mehrfam/i.test(a || ""); }

  /* Mit Artikel fürs Satzinnere */
  var WORT = { "Balkon":"ein Balkon", "Terrasse":"eine Terrasse", "Balkon / Terrasse":"ein Balkon", "Garten":"ein Garten", "Lift":"ein Lift",
               "Garage / Tiefgarage":"ein Garagenplatz", "Aussenparkplatz":"ein Aussenparkplatz", "Keller / Estrich":"ein Keller oder Estrich",
               "Waschturm in der Wohnung":"eine eigene Waschmaschine", "Aussicht":"eine schöne Aussicht", "Cheminée":"ein Cheminée",
               "Wärmepumpe":"eine Wärmepumpe", "Solaranlage":"eine Solaranlage" };
  function wort(a){ return WORT[a] || a; }
  function liste(l){ l = l.map(wort); return l.length < 2 ? l.join("") : l.slice(0, -1).join(", ") + " und " + l[l.length - 1]; }

  function objekt(d){
    var z = zi(d.zi), a = d.art || "";
    if (/mehrfam/i.test(a)) return { n:"Mehrfamilienhaus", g:"n" };
    if (/reihen|doppel/i.test(a)) return { n:(z ? z + "-Zimmer-" : "") + "Reihenhaus", g:"n" };
    if (istHaus(a)) return { n:(z ? z + "-Zimmer-" : "") + "Einfamilienhaus", g:"n" };
    if (/anderes/i.test(a)) return { n:"Immobilie", g:"f" };
    return { n:(z ? z + "-Zimmer-" : "") + "Wohnung", g:"f" };
  }
  function eigenschaft(zustand, g){
    if (/neuwertig/i.test(zustand || "")) return "neuwertige" + (g === "n" ? "s" : "");
    if (/gepflegt/i.test(zustand || "")) return "gepflegte" + (g === "n" ? "s" : "");
    return "";
  }
  function gross(s){ return s.charAt(0).toUpperCase() + s.slice(1); }

  function titel(d){
    var o = objekt(d), e = eigenschaft(d.zustand, o.g), aus = d.aus || [];
    var plus = ["Aussicht", "Garten", "Terrasse", "Balkon", "Cheminée"].filter(function(x){ return aus.indexOf(x) > -1; })[0];
    var t = gross((e ? e + " " : "") + o.n);
    if (plus) t += " mit " + plus;
    else if (/renovationsbed/i.test(d.zustand || "")) t += " mit Potenzial";
    return t;
  }
  function text(d){
    var o = objekt(d), e = eigenschaft(d.zustand, o.g), aus = d.aus || [], s = [];
    var ort = d.gemeinde ? " in " + d.gemeinde : "";
    var fl = parseFloat(d.fl) >= 10 ? Math.round(parseFloat(d.fl)) + " m² Wohnfläche" : "";
    s.push((o.g === "n" ? "Dieses " : "Diese ") + (e ? e.replace(/s$/, "") + " " : "") + o.n + ort + (fl ? " bietet " + fl : " sucht neue Eigentümer") + (d.etage ? (/^\d+\. ?(OG|UG|Stock)/i.test(d.etage) ? " im " + d.etage : /^(EG|Erdgeschoss|Dachgeschoss|DG)/i.test(d.etage) ? " im " + d.etage : " (" + d.etage + ")") : "") + ".");
    if (aus.length) s.push((aus.length > 1 ? "Dazu gehören " : "Dazu gehört ") + liste(aus) + ".");
    if (d.renovation) s.push("Zuletzt erneuert: " + d.renovation.replace(/\.$/, "") + ".");
    if (/renovationsbed/i.test(d.zustand || "")) s.push("Wer gern selbst gestaltet, findet hier viel Spielraum.");
    if (d.beschr) s.push(d.beschr);
    if (d.frei) s.push("Bezug: " + d.frei.replace(/\.$/, "") + ".");
    return s.join(" ");
  }

  var HAUS = '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 22 24 8l17 14M12 19v20h24V19"/><circle cx="24" cy="28" r="5"/></svg>';

  /* el: Zielelement, d: Angaben, bild: {src, hinweis} oder null */
  function zeige(el, d, bild){
    var t = titel(d), x = text(d), alt = el._xp || {};
    var f = [];
    if (parseFloat(d.fl) >= 10) f.push(["Wohnfläche", Math.round(parseFloat(d.fl)) + " m²"]);
    if (zi(d.zi)) f.push(["Zimmer", zi(d.zi)]);
    if (/^\d{4}$/.test(d.bj || "")) f.push(["Baujahr", d.bj]);
    if (d.preis) f.push(["Preis", d.preis]);
    var ort = [d.plz, d.gemeinde].filter(Boolean).join(" ") || "Ihre Gemeinde";
    var neu = function(k, v){ return alt[k] !== undefined && alt[k] !== v ? ' class="neu"' : ""; };
    var ft = f.map(function(p){ return p[1]; }).join("|");
    el.innerHTML =
      '<article class="xp" aria-label="Entwurf Ihres Exposés">' +
        '<div class="xp-cover">' + (bild && bild.src ? '<img src="' + esc(bild.src) + '" alt="">' + (bild.hinweis ? '<span class="xp-note">' + esc(bild.hinweis) + '</span>' : "")
          : '<div class="xp-ph">' + HAUS + 'Hier kommt Ihr erstes Foto hin</div>') + '<span class="xp-tag">Entwurf</span></div>' +
        '<div class="xp-b"><p class="xp-loc"><span' + neu("ort", ort) + '>' + esc(ort) + '</span></p>' +
          '<h3><span' + neu("t", t) + '>' + esc(t) + '</span></h3>' +
          (f.length ? '<dl class="xp-facts">' + f.map(function(p){ return '<div><dt>' + p[0] + '</dt><dd><span' + neu("f", ft) + '>' + esc(p[1]) + '</span></dd></div>'; }).join("") + '</dl>' : "") +
          '<p class="xp-text"><span' + neu("x", x) + '>' + esc(x) + '</span></p>' +
          '<div class="xp-foot"><b>Eigenhand</b><span>eigenhand.ch</span></div></div>' +
      '</article>';
    el._xp = { ort:ort, t:t, x:x, f:ft };
  }
  return { zeige: zeige, titel: titel, text: text };
})();
