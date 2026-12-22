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

  /* Kurze Lage-Texte pro Gemeinde, nur unstrittige Angaben. Fehlt die Gemeinde, entfällt der Abschnitt. */
  var LAGE = {
    "zürich":"Arbeit, Kultur, See und Wald liegen in Zürich nah beieinander.",
    "winterthur":"Winterthur verbindet Altstadt, Kultur und Parks mit der schnellen Bahn nach Zürich.",
    "bülach":"Bülach ist das Zentrum des Zürcher Unterlands, mit Altstadt und direkter Bahn nach Zürich und Winterthur.",
    "kloten":"In Kloten sind S-Bahn, Flughafen und Wald nah, und in die Stadt ist es nicht weit.",
    "wallisellen":"Wallisellen hat S-Bahn, Glattalbahn und das Glattzentrum direkt im Ort.",
    "dübendorf":"Dübendorf grenzt an die Stadt Zürich und ist mit S-Bahn und Glattalbahn gut erschlossen.",
    "opfikon":"Opfikon grenzt an Zürich, mit Glattpark, S-Bahn und Glattalbahn.",
    "uster":"Uster liegt am Greifensee, mit der S-Bahn direkt nach Zürich.",
    "volketswil":"Volketswil liegt nahe am Greifensee und bietet viele Einkaufsmöglichkeiten.",
    "dietlikon":"Dietlikon hat eine eigene S-Bahn-Station und liegt zwischen Zürich und Winterthur.",
    "bassersdorf":"Bassersdorf liegt zwischen Zürich und Winterthur und hat eine eigene S-Bahn-Station.",
    "nürensdorf":"Nürensdorf liegt ländlich zwischen Bassersdorf und Winterthur.",
    "wangen-brüttisellen":"Wangen-Brüttisellen liegt am Waldrand, nahe bei Dübendorf, Zürich und Winterthur.",
    "winkel":"Winkel liegt ländlich zwischen Kloten und Bülach.",
    "bachenbülach":"Bachenbülach liegt direkt neben Bülach, mit kurzen Wegen zu Bahnhof und Einkauf.",
    "embrach":"Embrach liegt im Embrachertal, umgeben von Wald und Feldern.",
    "rümlang":"Rümlang liegt zwischen Zürich und dem Flughafen und hat eine eigene S-Bahn-Station.",
    "oberglatt":"Oberglatt liegt an der Glatt und hat eine eigene S-Bahn-Station.",
    "niederhasli":"Niederhasli liegt im Grünen und hat eine eigene S-Bahn-Station.",
    "dielsdorf":"Dielsdorf liegt am Fuss der Lägern und hat eine eigene S-Bahn-Station.",
    "regensdorf":"Regensdorf liegt im Furttal, mit S-Bahn nach Zürich und dem Katzensee in der Nähe.",
    "dietikon":"Dietikon liegt im Limmattal, mit Bahn und Limmattalbahn Richtung Zürich.",
    "eglisau":"Eglisau liegt am Rhein, mit einem historischen Städtchen direkt am Wasser.",
    "glattfelden":"Glattfelden liegt ländlich an der Glatt, nahe am Rhein.",
    "küsnacht":"Küsnacht liegt am rechten Zürichseeufer, mit der S-Bahn in die Stadt.",
    "meilen":"Meilen liegt am Zürichsee, mit S-Bahn nach Zürich und Fähre nach Horgen."
  };
  function lage(d){ return LAGE[(d.gemeinde || "").trim().toLowerCase().replace(/ (stadt|zh)$/, "")] || ""; }

  /* Symbole zur Ausstattung, 24er-Raster, nur Linien */
  var SYM = {
    "Balkon":"M3 12.5h18M4 20.5h16M5 12.5v8M9.7 12.5v8M14.3 12.5v8M19 12.5v8M8 12.5v-9h8v9",
    "Terrasse":"M12 4v16.5M3.5 11.5a8.5 7.5 0 0 1 17 0zM8 20.5h8",
    "Garten":"M12 21v-9M12 15.5a6 6 0 1 1 0-12 6 6 0 0 1 0 12zM12 12.5l2.8-2.8M6 21h12",
    "Aussicht":"M2.5 19 9 8l4 6.5 2.3-3.4L21.5 19zM17.5 7.5a1.8 1.8 0 1 0 0-3.6 1.8 1.8 0 0 0 0 3.6z",
    "Lift":"M5 3h14v18H5zM9 10.3 12 7.300l3 3M9 13.700l3 3 3-3",
    "Garage / Tiefgarage":"M3 20.500V9l9-5 9 5v11.500M7 20.500V12h10v8.500M7 16.200h10",
    "Aussenparkplatz":"M4 4h16v16H4zM10 17V7.500h3.200a2.900 2.900 0 0 1 0 5.800H10",
    "Keller / Estrich":"M3.500 20h4.200v-4h4.200v-4H16V8h4.500",
    "Cheminée":"M12.500 3c.7 3.800 5 5.200 5 10.500a5.500 5.500 0 0 1-11 0c0-2.200 1-3.600 2.200-4.500.2 1.600.8 2.500 1.600 2.900C10 8.800 10.900 5.300 12.500 3z",
    "Wärmepumpe":"M3 6h18v12H3zM10 15.500a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7zM17.300 9.500v5",
    "Solaranlage":"M5.500 5h13L21.500 15h-19zM12 5v10M4 10h16M12 15v5M8 20h8",
    "Waschturm in der Wohnung":"M5 3h14v18H5zM12 17.500a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM8.500 6.300h2.500"
  };
  /* «4,5-Zimmer-» nie nach der Zahl trennen */
  function ganz(t){ return esc(t).replace(/(\d+(?:,5)?-Zimmer-)/, '<span class="xp-ganz">$1</span>').replace(/(\d) m²/, '$1&nbsp;m²'); }
  function sym(k){ return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + (SYM[k] || "m5 12.5 4.500 4.500L19 7.500") + '"/></svg>'; }

  /* el: Zielelement, d: Angaben, bild: {src, galerie:[css-Hintergrund], hinweis} oder null.
     Ein Aufbau, zwei Ansichten: ab 680 px Breite Doppelseite, darunter ein Blatt (expose.css). */
  function zeige(el, d, bild){
    bild = bild || {};
    var alt = el._xp, s = saetze(d), aus = (d.aus || []).slice(0, 6), wo = lage(d), f = [];
    if (parseFloat(d.fl) >= 10) f.push(["Wohnfläche", Math.round(parseFloat(d.fl)) + " m²"]);
    if (zi(d.zi)) f.push(["Zimmer", zi(d.zi)]);
    if (/^\d{4}$/.test(d.bj || "")) f.push(["Baujahr", d.bj]);
    if (d.preis && f.length < 3) f.push(["Verkaufspreis", d.preis]);
    var ort = [d.plz, d.gemeinde].filter(Boolean).join(" ") || "Ihre Gemeinde";
    var neu = function(k){ return alt && !alt[k] ? ' class="neu"' : ""; }, jetzt = {};
    s.concat(aus, wo ? [wo] : []).forEach(function(k){ jetzt[k] = 1; });
    var g = bild.galerie || [], gal = "";
    for (var i = 0; i < 3; i++) gal += g[i] ? '<i style="' + esc(g[i]) + '"></i>' : '<i class="frei"></i>';
    el.innerHTML = '<div class="xp-rahmen"><article class="xp" aria-label="Entwurf Ihres Exposés">' +
      '<div class="xp-cover' + (bild.src ? " bild" : "") + '">' +
        (bild.src ? '<img src="' + esc(bild.src) + '" alt="">' : '<div class="xp-ph">' + HAUS + 'Hier kommt Ihr erstes Foto hin</div>') +
        '<div class="xp-kopf"><b><img src="img/' + (bild.src ? "logo-mint" : "logo") + '.png" alt="">Eigenhand</b><span>Entwurf</span></div>' +
        '<div class="xp-titel"><p class="xp-loc">' + esc(ort) + '</p><h3>' + ganz(titel(d)) + '</h3></div></div>' +
      '<div class="xp-innen">' +
        (f.length ? '<dl class="xp-fakten">' + f.map(function(p){ return '<div><dt>' + p[0] + '</dt><dd>' + esc(p[1]) + '</dd></div>'; }).join("") + '</dl>' : "") +
        '<div class="xp-galerie" aria-hidden="true">' + gal + '</div>' +
        '<div class="xp-text"><p class="xp-auftakt"><span' + neu(s[0]) + '>' + ganz(s[0]) + '</span></p>' +
          (s.length > 1 ? '<p>' + s.slice(1).map(function(x){ return '<span' + neu(x) + '>' + esc(x) + '</span>'; }).join(" ") + '</p>' : "") + '</div>' +
        (aus.length ? '<ul class="xp-aus">' + aus.map(function(x){ return '<li' + neu(x) + '>' + sym(x) + '<span>' + esc(KURZ[x] || x) + '</span></li>'; }).join("") + '</ul>' : "") +
        (wo ? '<div class="xp-lage"><b>Lage</b><p><span' + neu(wo) + '>' + esc(wo) + '</span></p></div>' : "") +
        '<div class="xp-foot"><span>' + esc(bild.hinweis || "Besichtigung nach Absprache") + '</span><b>eigenhand.ch</b></div>' +
      '</div></article></div>';
    el._xp = jetzt;
  }
  return { zeige: zeige, titel: titel, text: text };
})();
