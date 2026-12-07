#!/usr/bin/env python3
"""Erzeugt die Ortsseiten von Eigenhand aus tools/orte.json.

Aufruf im Projektordner:   python3 tools/build_orte.py

Erzeugt pro Ort eine Datei immobilie-verkaufen-<slug>.html, aktualisiert die
Ortsliste in der sitemap.xml und die Footer-Links in index.html und ratgeber.html.
"""

import json
import os
import re
from datetime import date

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BASE = "https://eigenhand.ch"
PREISE = {"Selbst": 1490, "Pro": 2490, "Begleitet": 6900}
PROVISION = 0.025  # Vergleichswert Maklerprovision


def chf(v):
    return "CHF " + f"{round(v):,}".replace(",", "'")


def esc(t):
    return (t.replace("&", "&amp;").replace("<", "&lt;")
             .replace(">", "&gt;").replace('"', "&quot;"))


def nachbarn_von(o, alle, n=6):
    gleich = [x for x in alle if x["slug"] != o["slug"] and x["bezirk"] == o["bezirk"]]
    andere = [x for x in alle if x["slug"] != o["slug"] and x["bezirk"] != o["bezirk"]]
    return (gleich + andere)[:n]


def seite(o, alle):
    name, slug = o["name"], o["slug"]
    flaeche = o["beispiel_flaeche"]
    ist_haus = flaeche >= 130
    typ = "Haus" if ist_haus else "Wohnung"
    satz = o["h"] if ist_haus else o["w"]
    wert = round(flaeche * satz / 10000) * 10000
    prov = wert * PROVISION
    spar_b = prov - PREISE["Begleitet"]
    spar_s = prov - PREISE["Selbst"]

    titel = f"Immobilie verkaufen in {name} – ohne Makler, zum Festpreis | Eigenhand"
    beschr = (f"Wohnung oder Haus in {name} ohne Maklerprovision verkaufen: Festpreis ab "
              f"CHF 1'490 statt rund {chf(prov)} Provision. Richtwerte, Ablauf und "
              f"kostenlose Wertberechnung.")
    url = f"{BASE}/immobilie-verkaufen-{slug}.html"

    nachbarn = nachbarn_von(o, alle)
    nachbar_links = " · ".join(
        f'<a href="immobilie-verkaufen-{n["slug"]}.html">{esc(n["name"])}</a>' for n in nachbarn)

    faq = [
        (f"Was kostet es, eine Immobilie in {name} ohne Makler zu verkaufen?",
         f"Bei Eigenhand zahlen Sie einen Festpreis: CHF 1'490 für das Paket «Selbst», "
         f"CHF 2'490 für «Pro» und CHF 6'900 für «Begleitet». Ein Makler verlangt bei einem "
         f"Objekt um {chf(wert)} mit 2.5 Prozent rund {chf(prov)}. Dazu kommen unabhängig vom "
         f"Anbieter die Notariats- und Grundbuchgebühren sowie die Grundstückgewinnsteuer."),
        (f"Wer beurkundet den Kaufvertrag in {name}?",
         f"Im Kanton Zürich muss jeder Kaufvertrag öffentlich beurkundet werden, mit oder ohne "
         f"Makler. Zuständig ist das Notariat und Grundbuchamt des Kreises, in dem die "
         f"Liegenschaft liegt; {name} gehört zum Bezirk {o['bezirk']}. Die Grundstückgewinnsteuer "
         f"erhebt im Kanton Zürich die Gemeinde, in diesem Fall also {name}."),
        (f"Wie lange dauert ein Verkauf in {name}?",
         "Von der Aufschaltung bis zur Beurkundung dauert es je nach Objekt und Preis meist "
         "zwei bis sechs Monate. Den grössten Einfluss hat ein realistischer Startpreis: Ein zu "
         "hoher Preis kostet die ersten Wochen, in denen ein Inserat am meisten gesehen wird."),
    ]

    faq_html = "\n".join(
        f'    <details><summary>{esc(q)}</summary><p>{esc(a)}</p></details>' for q, a in faq)

    ld_faq = json.dumps({
        "@context": "https://schema.org", "@type": "FAQPage",
        "mainEntity": [{"@type": "Question", "name": q,
                        "acceptedAnswer": {"@type": "Answer", "text": a}} for q, a in faq]
    }, ensure_ascii=False)

    ld_service = json.dumps({
        "@context": "https://schema.org", "@type": "Service",
        "name": f"Immobilienverkauf zum Festpreis in {name}",
        "serviceType": "Immobilienverkauf ohne Maklerprovision",
        "provider": {"@type": "RealEstateAgent", "name": "Eigenhand", "url": BASE + "/",
                     "email": "info@eigenhand.ch",
                     "address": {"@type": "PostalAddress", "postalCode": "8302",
                                 "addressLocality": "Kloten", "addressRegion": "ZH",
                                 "addressCountry": "CH"}},
        "areaServed": {"@type": "City", "name": name, "postalCode": o["plz"],
                       "addressRegion": "ZH", "addressCountry": "CH"},
        "url": url,
        "offers": [{"@type": "Offer", "name": k, "price": str(v), "priceCurrency": "CHF"}
                   for k, v in PREISE.items()]
    }, ensure_ascii=False)

    ld_crumb = json.dumps({
        "@context": "https://schema.org", "@type": "BreadcrumbList",
        "itemListElement": [
            {"@type": "ListItem", "position": 1, "name": "Startseite", "item": BASE + "/"},
            {"@type": "ListItem", "position": 2, "name": f"Verkaufen in {name}", "item": url}]
    }, ensure_ascii=False)

    return f"""<!doctype html>
<html lang="de-CH">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>{esc(titel)}</title>
<meta name="description" content="{esc(beschr)}">
<link rel="canonical" href="{url}">
<meta property="og:type" content="website">
<meta property="og:url" content="{url}">
<meta property="og:title" content="Immobilie verkaufen in {esc(name)} – zum Festpreis statt Provision">
<meta property="og:description" content="{esc(beschr)}">
<meta property="og:image" content="{BASE}/img/hero.jpg">
<meta property="og:site_name" content="Eigenhand">
<meta property="og:locale" content="de_CH">
<meta name="theme-color" content="#123D2F">
<link rel="icon" href="/favicon.ico" sizes="any">
<link rel="icon" type="image/png" sizes="32x32" href="/img/favicon-32.png">
<link rel="apple-touch-icon" href="/img/apple-touch-icon.png">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Schibsted+Grotesk:wght@400;500;600;700;800&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/orte.css">
<script type="application/ld+json">{ld_service}</script>
<script type="application/ld+json">{ld_faq}</script>
<script type="application/ld+json">{ld_crumb}</script>
</head>
<body>

<header>
  <div class="bar">
    <a class="brand" href="/" aria-label="Eigenhand Startseite">
      <img src="/img/logo.png" alt="" style="height:27px;width:auto;display:block">Eigenhand
    </a>
    <nav class="links" aria-label="Hauptnavigation">
      <a href="/#ablauf">Ablauf</a>
      <a href="/#preise">Preise</a>
      <a href="/ratgeber.html">Ratgeber</a>
      <a href="/?g={slug}#bewertung" class="btn">Wert berechnen</a>
    </nav>
  </div>
</header>

<div class="wrap">
  <p class="crumb"><a href="/">Eigenhand</a> › Verkaufen in {esc(name)}</p>

  <div class="top">
    <h1>Immobilie verkaufen in {esc(name)} – ohne Makler, zum Festpreis</h1>
    <p class="lead">{esc(o['intro'])}</p>
    <div class="cta">
      <a href="/?g={slug}#bewertung" class="btn">Was ist mein Zuhause wert?</a>
      <a href="/#preise" class="btn sec">Pakete ansehen</a>
    </div>
    <p class="hint">Kostenlos · Richtwert und Ersparnis in 60 Sekunden · ohne Anruf</p>
  </div>
</div>

<div class="wrap">
  <section>
    <h2>Was Sie in {esc(name)} sparen</h2>
    <p class="body">Die Maklerprovision wird in Prozent des Verkaufspreises berechnet und steigt
      deshalb mit dem Wert Ihrer Immobilie. Bei Eigenhand zahlen Sie unabhängig vom Preis einen
      festen Betrag. Ein Beispiel für {esc(name)}:</p>

    <div class="calc">
      <div class="row"><span>{flaeche} m² {typ} in {esc(name)}<small>rund {chf(satz)} pro m² (Richtwert)</small></span><b>{chf(wert)}</b></div>
      <div class="row"><span>Makler, 2.5 % Provision</span><b>{chf(prov)}</b></div>
      <div class="row"><span>Eigenhand «Begleitet»<small>wir übernehmen Besichtigungen und Verhandlung</small></span><b>{chf(PREISE['Begleitet'])}</b></div>
      <div class="row tot"><span>Bleibt Ihnen mehr</span><b>{chf(spar_b)}</b></div>
      <p class="note">Machen Sie mehr selbst («Selbst», {chf(PREISE['Selbst'])}), sind es bis {chf(spar_s)}.
        Vor Steuern. Richtwerte, Stand November 2026, keine amtlichen Daten und keine verbindliche
        Bewertung.{' Bei Häusern ist der Landwert nicht eingerechnet.' if ist_haus else ''}</p>
    </div>

    <div class="prices">
      <div><span>Richtwert Eigentumswohnungen in {esc(name)}</span><b>ca. {chf(o['w'])} / m²</b></div>
      <div><span>Richtwert Häuser in {esc(name)}</span><b>ca. {chf(o['h'])} / m²</b></div>
    </div>
    <p class="hint"><a href="/?g={slug}#bewertung">Mit Ihren eigenen Angaben rechnen →</a></p>
  </section>

  <section>
    <h2>Der Markt in {esc(name)}</h2>
    <p class="body">{esc(o['markt'])}</p>
    <div class="tip"><b>Tipp für Ihr Inserat:</b> {esc(o['tipp'])}</div>
  </section>

  <section>
    <h2>So läuft der Verkauf ab</h2>
    <p class="body">Sie bleiben Verkäufer und entscheiden alles selbst. Eigenhand übernimmt genau
      so viel, wie Sie möchten.</p>
    <div class="pk">
      <a href="/#preise"><span class="n">Selbst</span><span class="d">Exposé, Preisschätzung und
        Inserate auf Homegate, ImmoScout24 und Acheter-Louer. Anfragen und Besichtigungen
        übernehmen Sie.</span><span class="p">CHF 1'490</span></a>
      <a href="/#preise"><span class="n">Pro</span><span class="d">Zusätzlich professionelle
        Objektfotos, Marktanalyse und Verkaufsdossier. Inserat online, bis verkauft ist.</span><span class="p">CHF 2'490</span></a>
      <a href="/#preise"><span class="n">Begleitet</span><span class="d">Wir führen die
        Besichtigungen in {esc(name)} durch, prüfen die Käufer, verhandeln und bereiten die
        Notariatsunterlagen vor.</span><span class="p">CHF 6'900</span></a>
    </div>
    <p class="hint">{esc(o['lokal'])}</p>
  </section>

  <section>
    <h2>Käufer, die in {esc(name)} suchen</h2>
    <p class="body">Kaufinteressenten können bei Eigenhand kostenlos einen Suchauftrag für
      {esc(name)} hinterlegen. Verkaufen Sie mit uns, informieren wir passende Suchende zuerst,
      oft noch bevor Ihr Inserat online ist.</p>
    <p class="hint"><a href="immobilie-kaufen-{slug}.html">Sie suchen selbst in {esc(name)}? Suchauftrag hinterlegen →</a></p>
  </section>

  <section>
    <h2>Häufige Fragen zum Verkauf in {esc(name)}</h2>
{faq_html}
  </section>

  <div class="end">
    <h2>Was ist Ihre Immobilie in {esc(name)} wert?</h2>
    <p>Vier Angaben genügen. Sie sehen sofort einen Richtwert und wie viel Ihnen gegenüber einem
      Makler bleibt. Danach erhalten Sie auf Wunsch gratis eine genaue Einschätzung per E-Mail,
      innert 24 Stunden und ohne Anruf.</p>
    <a href="/?g={slug}#bewertung" class="btn">Jetzt kostenlos berechnen</a>
  </div>

  <p class="nearby">Auch in der Nähe: {nachbar_links}</p>
</div>

{FUSS}

</body>
</html>
"""



KOPF_LINKS = """<link rel="icon" href="/favicon.ico" sizes="any">
<link rel="icon" type="image/png" sizes="32x32" href="/img/favicon-32.png">
<link rel="apple-touch-icon" href="/img/apple-touch-icon.png">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Schibsted+Grotesk:wght@400;500;600;700;800&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/orte.css">"""

FUSS = """<footer>
  <div class="row">
    <span><strong style="color:#fff">Eigenhand</strong> · Festpreis statt Provision. Schwerpunkt Kanton Zürich, Deutschschweiz auf Anfrage.</span>
    <span><a href="/ratgeber.html">Ratgeber</a> · <a href="/kaufen.html">Suchauftrag</a> · <a href="/#impressum">Impressum</a> · <a href="/#datenschutz">Datenschutz</a> · <a href="/#agb">AGB</a> · <a href="mailto:info@eigenhand.ch">info@eigenhand.ch</a></span>
  </div>
</footer>"""


def kopf(titel, beschr, url, og_titel, lds):
    ld = "\n".join(f'<script type="application/ld+json">{x}</script>' for x in lds)
    return f"""<!doctype html>
<html lang="de-CH">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>{esc(titel)}</title>
<meta name="description" content="{esc(beschr)}">
<link rel="canonical" href="{url}">
<meta property="og:type" content="website">
<meta property="og:url" content="{url}">
<meta property="og:title" content="{esc(og_titel)}">
<meta property="og:description" content="{esc(beschr)}">
<meta property="og:image" content="{BASE}/img/hero.jpg">
<meta property="og:site_name" content="Eigenhand">
<meta property="og:locale" content="de_CH">
<meta name="theme-color" content="#123D2F">
{KOPF_LINKS}
{ld}
</head>
<body>

<header>
  <div class="bar">
    <a class="brand" href="/" aria-label="Eigenhand Startseite">
      <img src="/img/logo.png" alt="" style="height:27px;width:auto;display:block">Eigenhand
    </a>
    <nav class="links" aria-label="Hauptnavigation">
      <a href="/#preise">Verkaufen</a>
      <a href="/kaufen.html">Kaufen</a>
      <a href="/ratgeber.html">Ratgeber</a>
      <a href="#suchauftrag" class="btn">Suchauftrag</a>
    </nav>
  </div>
</header>
"""


def ld_faq(faq):
    return json.dumps({"@context": "https://schema.org", "@type": "FAQPage",
                       "mainEntity": [{"@type": "Question", "name": q,
                                       "acceptedAnswer": {"@type": "Answer", "text": a}} for q, a in faq]},
                      ensure_ascii=False)


def ld_crumb(teile):
    return json.dumps({"@context": "https://schema.org", "@type": "BreadcrumbList",
                       "itemListElement": [{"@type": "ListItem", "position": i + 1, "name": n, "item": u}
                                           for i, (n, u) in enumerate(teile)]}, ensure_ascii=False)


def sa_form(orte, sel=None):
    teile = []
    for bez in sorted({o["bezirk"] for o in orte}):
        boxes_b = "\n".join(
            f'          <label class="sa-chk"><input type="checkbox" name="gemeinden" value="{esc(o["name"])}" '
            f'data-slug="{o["slug"]}"{" checked" if o["slug"] == sel else ""}> {esc(o["name"])}</label>'
            for o in sorted([x for x in orte if x["bezirk"] == bez], key=lambda x: x["name"]))
        teile.append(f'        <p class="sa-bez">Bezirk {esc(bez)}</p>\n        <div class="sa-grid">\n{boxes_b}\n        </div>')
    boxes = "\n".join(teile)
    return f"""  <form class="sa-form" id="suchauftrag" novalidate>
    <h2>Ihr Suchauftrag</h2>
    <p class="body">Kostenlos und unverbindlich. Wir melden uns, sobald wir ein passendes Objekt
      verkaufen. Sie können den Suchauftrag jederzeit löschen lassen.</p>
    <div class="sa-fields">
      <fieldset><legend>Was suchen Sie?</legend>
        <div class="sa-row">
          <label class="sa-chk"><input type="radio" name="objektart" value="Wohnung" checked> Wohnung</label>
          <label class="sa-chk"><input type="radio" name="objektart" value="Haus"> Haus</label>
          <label class="sa-chk"><input type="radio" name="objektart" value="Wohnung oder Haus"> Beides</label>
        </div>
      </fieldset>
      <fieldset><legend>Wo?</legend>
        <label class="sa-chk"><input type="checkbox" name="gemeinden" value="Ganzer Kanton Zürich" data-slug="kanton"> Ganzer Kanton Zürich</label>
{boxes}
        <input class="sa-in" type="text" name="weitere" placeholder="Weitere Gemeinden (optional)">
      </fieldset>
      <div class="sa-two">
        <label>Zimmer ab
          <select class="sa-in" name="zimmer"><option value="">egal</option><option>2.5</option><option>3.5</option><option selected>4.5</option><option>5.5</option><option>6.5</option></select></label>
        <label>Budget bis (CHF)
          <input class="sa-in" type="text" name="budget" inputmode="numeric" placeholder="z. B. 1'200'000"></label>
        <label>Bezug
          <select class="sa-in" name="bezug"><option>so bald wie möglich</option><option>in 3 bis 6 Monaten</option><option>in 6 bis 12 Monaten</option><option>später</option></select></label>
        <label>Finanzierung
          <select class="sa-in" name="finanzierung"><option>in Abklärung</option><option>Bestätigung der Bank vorhanden</option><option>noch offen</option></select></label>
      </div>
      <label class="sa-chk"><input type="checkbox" name="muss_verkaufen"> Ich muss zuerst meine jetzige Immobilie verkaufen</label>
      <div class="sa-two">
        <label>Name<input class="sa-in" type="text" name="name" autocomplete="name" required></label>
        <label>E-Mail<input class="sa-in" type="email" name="email" autocomplete="email" required></label>
        <label>Telefon (optional)<input class="sa-in" type="tel" name="telefon" autocomplete="tel"></label>
      </div>
      <label>Was ist Ihnen sonst wichtig? (optional)<textarea class="sa-in" name="bemerkungen" rows="3" placeholder="z. B. Garten, Lift, ruhige Lage, Schulweg"></textarea></label>
      <input type="text" name="hp_field" tabindex="-1" autocomplete="off" class="sa-hp" aria-hidden="true">
      <label class="sa-chk sa-ok"><input type="checkbox" name="einwilligung"> <span>Ich bin einverstanden, dass Eigenhand meine Angaben speichert und mich bei passenden Objekten kontaktiert. Ich kann den Suchauftrag jederzeit löschen lassen (<a href="/#datenschutz">Datenschutz</a>).</span></label>
      <button type="submit" class="btn">Suchauftrag speichern</button>
    </div>
    <p class="sa-msg" role="status" aria-live="polite"></p>
  </form>"""


def tragbarkeit(preis):
    # Faustregel Schweizer Banken: 5 % kalk. Zins auf 80 %, 1 % Unterhalt,
    # Amortisation der 2. Hypothek (80 % -> 66.7 %) in 15 Jahren, max. 1/3 des Einkommens
    kosten = preis * 0.8 * 0.05 + preis * 0.01 + preis * (0.8 - 2 / 3) / 15
    return round(kosten * 3 / 1000) * 1000


def kaeufer_seite(o, alle):
    name, slug = o["name"], o["slug"]
    wert = round(100 * o["w"] / 10000) * 10000
    ek = wert * 0.2
    eink = tragbarkeit(wert)
    titel = f"Wohnung oder Haus kaufen in {name} – Suchauftrag | Eigenhand"
    beschr = (f"Sie suchen Wohneigentum in {name}? Hinterlegen Sie kostenlos einen Suchauftrag. "
              f"Richtwerte pro m², Eigenkapital und Tragbarkeit für {name} auf einen Blick.")
    url = f"{BASE}/immobilie-kaufen-{slug}.html"
    faq = [
        (f"Wie viel Eigenkapital brauche ich für eine Wohnung in {name}?",
         f"Banken verlangen in der Regel mindestens 20 Prozent des Kaufpreises als Eigenmittel, "
         f"davon mindestens 10 Prozent nicht aus der Pensionskasse. Bei einer Wohnung um "
         f"{chf(wert)} sind das rund {chf(ek)}."),
        (f"Welches Einkommen brauche ich für eine Wohnung in {name}?",
         f"Banken rechnen mit einem kalkulatorischen Zins von 5 Prozent, 1 Prozent Unterhalt und "
         f"der Amortisation der zweiten Hypothek. Diese Kosten sollen höchstens einen Drittel des "
         f"Bruttoeinkommens ausmachen. Bei {chf(wert)} ergibt das grob {chf(eink)} pro Jahr. "
         f"Das ist eine Faustregel und keine Finanzierungszusage."),
        ("Welche Kosten kommen beim Kauf dazu?",
         "Im Kanton Zürich gibt es keine Handänderungssteuer. Dazu kommen Gebühren für Notariat "
         "und Grundbuch sowie gegebenenfalls für die Errichtung von Schuldbriefen. Die genauen "
         "Beträge nennt Ihnen das zuständige Notariat."),
        ("Was kostet der Suchauftrag?",
         "Nichts. Wir speichern Ihre Suchkriterien und melden uns, wenn wir ein passendes Objekt "
         "verkaufen. Sie können den Suchauftrag jederzeit per E-Mail löschen lassen."),
    ]
    faq_html = "\n".join(f'    <details><summary>{esc(q)}</summary><p>{esc(a)}</p></details>' for q, a in faq)
    nachbarn = nachbarn_von(o, alle)
    links = " · ".join(f'<a href="immobilie-kaufen-{n["slug"]}.html">{esc(n["name"])}</a>' for n in nachbarn)
    return kopf(titel, beschr, url, f"Wohneigentum kaufen in {name}",
                [ld_faq(faq), ld_crumb([("Startseite", BASE + "/"), ("Kaufen", BASE + "/kaufen.html"),
                                        (f"Kaufen in {name}", url)])]) + f"""
<div class="wrap">
  <p class="crumb"><a href="/">Eigenhand</a> › <a href="/kaufen.html">Kaufen</a> › {esc(name)}</p>

  <div class="top">
    <h1>Wohnung oder Haus kaufen in {esc(name)}</h1>
    <p class="lead">Gute Objekte in {esc(name)} sind oft schnell weg. Mit einem Suchauftrag bei
      Eigenhand erfahren Sie von passenden Wohnungen und Häusern, die wir verkaufen, oft noch
      bevor sie auf den Portalen erscheinen.</p>
    <div class="cta"><a href="#suchauftrag" class="btn">Suchauftrag hinterlegen</a></div>
    <p class="hint">Kostenlos · 2 Minuten · jederzeit löschbar</p>
  </div>
</div>

<div class="wrap">
  <section>
    <h2>Was Wohneigentum in {esc(name)} kostet</h2>
    <div class="prices">
      <div><span>Richtwert Eigentumswohnungen</span><b>ca. {chf(o['w'])} / m²</b></div>
      <div><span>Richtwert Häuser</span><b>ca. {chf(o['h'])} / m²</b></div>
    </div>
    <div class="calc">
      <div class="row"><span>100 m² Wohnung in {esc(name)}<small>Richtwert</small></span><b>{chf(wert)}</b></div>
      <div class="row"><span>Eigenmittel, mindestens 20 %</span><b>{chf(ek)}</b></div>
      <div class="row tot"><span>Nötiges Bruttoeinkommen<small>Faustregel der Banken</small></span><b>ca. {chf(eink)} / Jahr</b></div>
      <p class="note">Kalkulatorischer Zins 5 %, Unterhalt 1 %, Amortisation der 2. Hypothek in
        15 Jahren, Kosten höchstens ein Drittel des Einkommens. Richtwerte, Stand November 2026,
        keine Finanzierungszusage.</p>
    </div>
  </section>

  <section>
    <h2>Wohnen in {esc(name)}</h2>
    <p class="body">{esc(o['markt'])}</p>
  </section>

  <section>
{sa_form(alle, slug)}
  </section>

  <section>
    <h2>Häufige Fragen zum Kauf in {esc(name)}</h2>
{faq_html}
  </section>

  <div class="end">
    <h2>Sie besitzen in {esc(name)} eine Immobilie?</h2>
    <p>Viele Käufer müssen zuerst selbst verkaufen. Mit Eigenhand verkaufen Sie zum Festpreis
      statt mit Provision und wissen sofort, wie viel Ihnen bleibt.</p>
    <a href="immobilie-verkaufen-{slug}.html" class="btn">Verkaufen in {esc(name)}</a>
  </div>

  <p class="nearby">Auch suchen in: {links}</p>
</div>

{FUSS}
<script src="/suchauftrag.js" defer></script>
</body>
</html>
"""


def kaufen_seite(orte):
    url = f"{BASE}/kaufen.html"
    titel = "Immobilie kaufen im Zürcher Unterland und Glattal – Suchauftrag | Eigenhand"
    beschr = ("Wohnung oder Haus kaufen in Kloten, Bülach, Dübendorf, Regensdorf und Umgebung: Hinterlegen Sie "
              "kostenlos einen Suchauftrag und erfahren Sie zuerst von passenden Objekten.")
    faq = [
        ("Was bringt mir ein Suchauftrag bei Eigenhand?",
         "Eigenhand verkauft Wohnungen und Häuser für Eigentümer im Zürcher Unterland und Glattal. Passt ein "
         "Objekt zu Ihrem Suchauftrag, informieren wir Sie direkt, oft noch bevor es auf den "
         "Portalen erscheint."),
        ("Was kostet der Suchauftrag?",
         "Nichts. Sie können ihn jederzeit per E-Mail ändern oder löschen lassen."),
        ("Was passiert mit meinen Daten?",
         "Wir verwenden Ihre Angaben nur, um Sie über passende Objekte zu informieren, und geben "
         "sie nicht an Dritte weiter. Details stehen in der Datenschutzerklärung."),
    ]
    faq_html = "\n".join(f'    <details><summary>{esc(q)}</summary><p>{esc(a)}</p></details>' for q, a in faq)
    links = " · ".join(f'<a href="immobilie-kaufen-{o["slug"]}.html">{esc(o["name"])}</a>' for o in orte)
    return kopf(titel, beschr, url, "Immobilie kaufen: Suchauftrag hinterlegen",
                [ld_faq(faq), ld_crumb([("Startseite", BASE + "/"), ("Kaufen", url)])]) + f"""
<div class="wrap">
  <p class="crumb"><a href="/">Eigenhand</a> › Kaufen</p>
  <div class="top">
    <h1>Wohnung oder Haus kaufen im Zürcher Unterland und Glattal</h1>
    <p class="lead">Hinterlegen Sie Ihren Suchauftrag. Passt ein Objekt, das wir verkaufen,
      melden wir uns bei Ihnen, oft noch bevor es auf den Portalen erscheint.</p>
    <div class="cta"><a href="#suchauftrag" class="btn">Suchauftrag hinterlegen</a></div>
    <p class="hint">Kostenlos · 2 Minuten · jederzeit löschbar</p>
  </div>
</div>

<div class="wrap">
  <section>
{sa_form(orte)}
  </section>

  <section>
    <h2>Preise und Tragbarkeit nach Gemeinde</h2>
    <p class="body">Richtwerte pro m², Eigenkapital und nötiges Einkommen: {links}</p>
  </section>

  <section>
    <h2>Häufige Fragen</h2>
{faq_html}
  </section>
</div>

{FUSS}
<script src="/suchauftrag.js" defer></script>
</body>
</html>
"""


def footer_links(orte):
    links = " · ".join(
        f'<a href="/immobilie-verkaufen-{o["slug"]}.html">{o["name"]}</a>' for o in orte)
    links_k = " · ".join(
        f'<a href="/immobilie-kaufen-{o["slug"]}.html">{o["name"]}</a>' for o in orte)
    return ('<div class="wrap row orte-links"><span>Verkaufen in Ihrer Gemeinde: '
            + links + '</span></div>\n  <div class="wrap row orte-links"><span>Kaufen: '
            + '<a href="/kaufen.html">Suchauftrag hinterlegen</a> · ' + links_k + "</span></div>")


def main():
    data = json.load(open(os.path.join(ROOT, "tools", "orte.json"), encoding="utf-8"))
    orte = data["orte"]
    heute = date.today().isoformat()

    for o in orte:
        pfad = os.path.join(ROOT, f"immobilie-verkaufen-{o['slug']}.html")
        open(pfad, "w", encoding="utf-8").write(seite(o, orte))
        print("geschrieben:", os.path.basename(pfad))

    for o in orte:
        pfad = os.path.join(ROOT, f"immobilie-kaufen-{o['slug']}.html")
        open(pfad, "w", encoding="utf-8").write(kaeufer_seite(o, orte))
        print("geschrieben:", os.path.basename(pfad))
    open(os.path.join(ROOT, "kaufen.html"), "w", encoding="utf-8").write(kaufen_seite(orte))
    print("geschrieben: kaufen.html")

    # sitemap.xml
    eintraege = "".join(
        f"\n  <url>\n    <loc>{BASE}/immobilie-verkaufen-{o['slug']}.html</loc>"
        f"\n    <lastmod>{heute}</lastmod>\n    <changefreq>monthly</changefreq>"
        f"\n    <priority>0.8</priority>\n  </url>" for o in orte)
    eintraege += "".join(
        f"\n  <url>\n    <loc>{BASE}/immobilie-kaufen-{o['slug']}.html</loc>"
        f"\n    <lastmod>{heute}</lastmod>\n    <changefreq>monthly</changefreq>"
        f"\n    <priority>0.7</priority>\n  </url>" for o in orte)
    eintraege += (f"\n  <url>\n    <loc>{BASE}/kaufen.html</loc>\n    <lastmod>{heute}</lastmod>"
                  f"\n    <changefreq>weekly</changefreq>\n    <priority>0.8</priority>\n  </url>")
    sm = open(os.path.join(ROOT, "sitemap.xml"), encoding="utf-8").read()
    sm = re.sub(r"\n\s*<!-- orte:start -->.*?<!-- orte:end -->", "", sm, flags=re.S)
    sm = sm.replace("</urlset>",
                    f"  <!-- orte:start -->{eintraege}\n  <!-- orte:end -->\n</urlset>")
    open(os.path.join(ROOT, "sitemap.xml"), "w", encoding="utf-8").write(sm)
    print("sitemap.xml aktualisiert")

    # Footer-Links auf Startseite und Ratgeber
    block = footer_links(orte)
    for datei in ("index.html", "ratgeber.html"):
        pfad = os.path.join(ROOT, datei)
        if not os.path.exists(pfad):
            continue
        html = open(pfad, encoding="utf-8").read()
        html = re.sub(r"\n?\s*<!-- orte:start -->.*?<!-- orte:end -->", "", html, flags=re.S)
        html = html.replace("</footer>",
                            f"  <!-- orte:start -->\n  {block}\n  <!-- orte:end -->\n</footer>", 1)
        open(pfad, "w", encoding="utf-8").write(html)
        print(datei, "Footer aktualisiert")


if __name__ == "__main__":
    main()
