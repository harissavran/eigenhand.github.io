/* Eigenhand – Live-Exposé.
   Baut aus wenigen Angaben Titel, Eckdaten und Beschreibung. Es steht nur drin,
   was der Kunde angegeben hat. Nichts wird dazuerfunden. */
"use strict";
var EXPOSE = (function(){
  function esc(s){ return (s == null ? "" : String(s)).replace(/[&<>"]/g, function(c){ return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]; }); }
  function zi(v){ var n = parseFloat(String(v || "").replace(",", ".")); return n >= 1 ? String(n).replace(".", ",") : ""; }
  function istHaus(a){ return /haus/i.test(a || "") && !/mehrfam/i.test(a || ""); }

  /* Ein Satz pro Ausstattung. Allgemein gehalten, damit er immer stimmt. Reihenfolge = Wichtigkeit. */
  var SATZ = [
    ["Aussicht", "Die Aussicht ist jeden Tag ein bisschen anders."],
    ["Garten", "Der eigene Garten holt das Leben nach draussen."],
    ["Terrasse", "Auf der Terrasse beginnt der Feierabend im Freien."],
    ["Balkon", "Auf dem Balkon trinken Sie den ersten Kaffee an der frischen Luft."],
    ["Cheminée", "Am Cheminée werden Winterabende gemütlich."],
    ["Lift", "Einkäufe und Kinderwagen fahren bequem mit dem Lift."],
    ["Garage / Tiefgarage", "Ihr Auto steht trocken in der Garage."],
    ["Waschturm in der Wohnung", "Gewaschen wird in den eigenen vier Wänden, ganz ohne Waschplan."],
    ["Wärmepumpe", "Geheizt wird mit einer Wärmepumpe."],
    ["Solaranlage", "Eine Solaranlage nutzt die Sonne vom Dach."],
    ["Keller / Estrich", "Was Sie nicht täglich brauchen, findet im Keller oder Estrich Platz."],
    ["Aussenparkplatz", "Ein eigener Aussenparkplatz gehört dazu."]
  ];
  var KURZ = { "Garage / Tiefgarage":"Garage", "Keller / Estrich":"Keller, Estrich", "Waschturm in der Wohnung":"Eigene Waschmaschine", "Aussenparkplatz":"Parkplatz" };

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
  function saetze(d){
    var o = objekt(d), e = eigenschaft(d.zustand, o.g), aus = d.aus || [], s = [];
    var ort = d.gemeinde ? " in " + d.gemeinde : "";
    var fl = parseFloat(d.fl) >= 10 ? Math.round(parseFloat(d.fl)) + " m² Wohnfläche" : "";
    var et = d.etage ? (/^(\d+\. ?(OG|UG|Stock)|EG|Erdgeschoss|Dachgeschoss|DG)/i.test(d.etage) ? " im " + d.etage : " (" + d.etage + ")") : "";
    s.push((o.g === "n" ? "Dieses " : "Diese ") + (e ? e.replace(/s$/, "") + " " : "") + o.n + ort + (fl ? " bietet " + fl : " sucht neue Eigentümer") + et + ".");
    if (d.beschr) s.push(/[.!?]$/.test(d.beschr) ? d.beschr : d.beschr + ".");
    SATZ.filter(function(x){ return aus.indexOf(x[0]) > -1; }).slice(0, 4).forEach(function(x){ s.push(x[1]); });
    if (d.renovation) s.push("Zuletzt erneuert: " + d.renovation.replace(/\.$/, "") + ".");
    if (/renovationsbed/i.test(d.zustand || "")) s.push("Wer gern selbst gestaltet, findet hier viel Spielraum.");
    if (d.frei) s.push("Bezug: " + d.frei.replace(/\.$/, "") + ".");
    return s;
  }
  function text(d){ return saetze(d).join(" "); }

  var HAUS = '<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 22 24 8l17 14M12 19v20h24V19"/><circle cx="24" cy="28" r="5"/></svg>';

  var HAKEN = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="m4 10.5 4 4 8-9"/></svg>';

  /* el: Zielelement, d: Angaben, bild: {src, galerie:[css-Hintergrund], hinweis, stapel} oder null */
  function zeige(el, d, bild){
    bild = bild || {};
    var alt = el._xp, s = saetze(d), aus = (d.aus || []).slice(0, 6), f = [];
    if (parseFloat(d.fl) >= 10) f.push(["Wohnfläche", Math.round(parseFloat(d.fl)) + " m²"]);
    if (zi(d.zi)) f.push(["Zimmer", zi(d.zi)]);
    if (/^\d{4}$/.test(d.bj || "")) f.push(["Baujahr", d.bj]);
    if (d.preis && f.length < 3) f.push(["Preis", d.preis]);
    var ort = [d.plz, d.gemeinde].filter(Boolean).join(" ") || "Ihre Gemeinde";
    var neu = function(k){ return alt && !alt[k] ? ' class="neu"' : ""; }, jetzt = {};
    s.concat(aus).forEach(function(k){ jetzt[k] = 1; });
    var g = bild.galerie || [], gal = "";
    for (var i = 0; i < 3; i++) gal += g[i] ? '<i style="' + esc(g[i]) + '"></i>' : '<i class="frei"></i>';
    var blatt =
      '<article class="xp" aria-label="Entwurf Ihres Exposés">' +
        '<div class="xp-kopf"><b><img src="img/logo.png" alt="">Eigenhand</b><span>Entwurf</span></div>' +
        '<div class="xp-cover' + (bild.src ? " bild" : "") + '">' +
          (bild.src ? '<img src="' + esc(bild.src) + '" alt="">' : '<div class="xp-ph">' + HAUS + 'Hier kommt Ihr erstes Foto hin</div>') +
          '<div class="xp-titel"><p class="xp-loc">' + esc(ort) + '</p><h3>' + esc(titel(d)) + '</h3></div></div>' +
        (f.length ? '<dl class="xp-fakten">' + f.map(function(p){ return '<div><dt>' + p[0] + '</dt><dd>' + esc(p[1]) + '</dd></div>'; }).join("") + '</dl>' : "") +
        '<div class="xp-galerie" aria-hidden="true">' + gal + '</div>' +
        '<div class="xp-b' + (aus.length ? "" : " eins") + '"><p class="xp-text">' + s.map(function(x){ return '<span' + neu(x) + '>' + esc(x) + '</span>'; }).join(" ") + '</p>' +
          (aus.length ? '<ul class="xp-aus">' + aus.map(function(x){ return '<li>' + HAKEN + '<span' + neu(x) + '>' + esc(KURZ[x] || x) + '</span></li>'; }).join("") + '</ul>' : "") + '</div>' +
        '<div class="xp-foot"><span>' + esc(bild.hinweis || "Besichtigung nach Absprache") + '</span><b>eigenhand.ch</b></div>' +
      '</article>';
    el.innerHTML = bild.stapel ? '<div class="xp-stapel">' + blatt + '</div>' : blatt;
    el._xp = jetzt;
  }
  return { zeige: zeige, titel: titel, text: text };
})();
