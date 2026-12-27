/* Eigenhand – Suchauftrag für Kaufinteressenten.
   Speichert in der Datenbank (Supabase, Tabelle leads) und benachrichtigt per FormSubmit.
   Genutzt von kaufen.html und den Seiten immobilie-kaufen-<ort>.html. */
(function(){
  var SB_URL = "https://mljsvtgzbkvqcnxcrdir.supabase.co";
  var SB_KEY = "sb_publishable_8lxy-lRs0zM1kZ3_qVESLw_Zidi1Q5w";
  var MAIL = "https://formsubmit.co/ajax/d04650ab719b66b27f6d1ffddb37cd96";

  function val(f, n){ var e = f.elements[n]; return e ? String(e.value || "").trim() : ""; }
  function checked(f, n){
    return Array.prototype.filter.call(f.querySelectorAll('input[name="' + n + '"]'), function(i){ return i.checked; })
      .map(function(i){ return i.value; });
  }

  /* Gemeinde aus ?g=... vorauswählen (kaufen.html) */
  try {
    var g = new URLSearchParams(location.search).get("g");
    if(g){ var box = document.querySelector('.sa-form input[name="gemeinden"][data-slug="' + g + '"]'); if(box) box.checked = true; }
  } catch(e){}

  Array.prototype.forEach.call(document.querySelectorAll(".sa-form"), function(f){
    var msg = f.querySelector(".sa-msg"), btn = f.querySelector("button[type=submit]");
    f.addEventListener("submit", function(ev){
      ev.preventDefault();
      if(val(f, "hp_field")){ done(); return; }
      var gem = checked(f, "gemeinden"); var weitere = val(f, "weitere");
      if(weitere) gem.push(weitere);
      if(!val(f, "name") || !val(f, "email")){ show("Bitte Name und E-Mail angeben.", true); return; }
      if(!gem.length){ show("Bitte mindestens eine Gemeinde wählen.", true); return; }
      if(!f.elements["einwilligung"].checked){ show("Bitte bestätigen Sie die Einwilligung.", true); return; }
      var mussVerkaufen = f.elements["muss_verkaufen"] && f.elements["muss_verkaufen"].checked;
      var notes = [
        "Finanzierung: " + (val(f, "finanzierung") || "–"),
        mussVerkaufen ? "MUSS ZUERST EIGENE IMMOBILIE VERKAUFEN" : "",
        val(f, "bemerkungen")
      ].filter(Boolean).join(" | ");
      var typ = "Suchauftrag Käufer" + (mussVerkaufen ? " + muss verkaufen" : "");
      var id = (window.crypto && crypto.randomUUID) ? crypto.randomUUID() : null;
      var row = {
        name: val(f, "name"), tel: val(f, "telefon") || null, email: val(f, "email"),
        art: val(f, "objektart") || null, plz: null, gemeinde: gem.join(", "),
        zi: val(f, "zimmer") || null, fl: null, bj: null,
        preis: val(f, "budget") || null, zeit: val(f, "bezug") || null, err: null,
        paket: typ, notes: notes, status: "neu", quelle: "website"
      };
      if(id) row.id = id;
      var mail = {
        _subject: "Eigenhand-Anfrage: " + typ, _captcha: "false",
        name: row.name, email: row.email, telefon: row.tel || "", objektart: row.art || "",
        gemeinden: row.gemeinde, zimmer_ab: row.zi || "", budget_bis: row.preis || "",
        bezug: row.zeit || "", hinweise: notes
      };
      btn.disabled = true; show("Wird gesendet …", false);
      var a = fetch(SB_URL + "/rest/v1/leads", { method: "POST",
        headers: { "apikey": SB_KEY, "Authorization": "Bearer " + SB_KEY, "Content-Type": "application/json", "Prefer": "return=minimal" },
        body: JSON.stringify(row) }).then(function(r){
          if(r.ok && id) fetch(SB_URL + "/functions/v1/bestaetigung", { method: "POST", headers: { "Content-Type": "application/json", "apikey": SB_KEY }, body: JSON.stringify({ art: "lead", id: id }) }).catch(function(){});
          return r.ok; }, function(){ return false; });
      var b = fetch(MAIL, { method: "POST", headers: { "Content-Type": "application/json", "Accept": "application/json" },
        body: JSON.stringify(mail) }).then(function(r){ return r.ok; }, function(){ return false; });
      Promise.all([a, b]).then(function(res){
        if(res[0] || res[1]) done();
        else { btn.disabled = false; show("Das hat leider nicht geklappt. Schreiben Sie uns bitte an info@eigenhand.ch oder per WhatsApp an 078 752 81 77.", true); }
      });
    });
    function show(t, err){ msg.textContent = t; msg.className = "sa-msg" + (err ? " err" : ""); }
    function done(){
      if(window.ehZaehl) ehZaehl("Gesendet: Suchauftrag");
      f.querySelector(".sa-fields").style.display = "none";
      show("Danke! Ihr Suchauftrag ist gespeichert. Sie erhalten gleich eine Bestätigung per E-Mail, und wir melden uns, sobald ein passendes Objekt da ist.", false);
      msg.classList.add("ok");
    }
  });
})();
