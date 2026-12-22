/* Eigenhand – gemeinsame Helfer für Objekt erfassen und Freigabe.
   Supabase: Publishable Key ist öffentlich und für die Website gedacht.
   Zugriffsregeln (RLS): anonym darf Objekte nur anlegen und Dateien nur hochladen,
   lesen kann nur der eingeloggte Eigenhand-Account. Den eigenen Stand sieht der Kunde
   ausschliesslich über seinen geheimen Link (Funktion objekt_stand). */
"use strict";
var EH = (function(){
  var SB_URL = "https://mljsvtgzbkvqcnxcrdir.supabase.co";
  var SB_KEY = "sb_publishable_8lxy-lRs0zM1kZ3_qVESLw_Zidi1Q5w";
  var MAIL_ENDPOINT = "https://formsubmit.co/ajax/d04650ab719b66b27f6d1ffddb37cd96";
  var BUCKET = "objekt-uploads";
  var H = { "apikey": SB_KEY, "Authorization": "Bearer " + SB_KEY };

  function uuid(){
    if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
    var b = new Uint8Array(16); crypto.getRandomValues(b);
    b[6] = (b[6] & 15) | 64; b[8] = (b[8] & 63) | 128;
    var h = Array.prototype.map.call(b, function(x){ return (x + 256).toString(16).slice(1); }).join("");
    return h.slice(0,8)+"-"+h.slice(8,12)+"-"+h.slice(12,16)+"-"+h.slice(16,20)+"-"+h.slice(20);
  }

  function insert(table, row){
    return fetch(SB_URL + "/rest/v1/" + table, {
      method: "POST",
      headers: Object.assign({ "Content-Type": "application/json", "Prefer": "return=minimal" }, H),
      body: JSON.stringify(row)
    }).then(function(r){ if(!r.ok) return r.text().then(function(t){ throw new Error("db " + r.status + " " + t); }); return true; });
  }

  function rpc(fn, args){
    return fetch(SB_URL + "/rest/v1/rpc/" + fn, {
      method: "POST",
      headers: Object.assign({ "Content-Type": "application/json" }, H),
      body: JSON.stringify(args)
    }).then(function(r){ if(!r.ok) throw new Error("rpc " + r.status); return r.json(); });
  }

  function upload(path, blob, type){
    return fetch(SB_URL + "/storage/v1/object/" + BUCKET + "/" + path, {
      method: "POST",
      headers: Object.assign({ "Content-Type": type || blob.type || "application/octet-stream", "x-upsert": "false", "cache-control": "3600" }, H),
      body: blob
    }).then(function(r){ if(!r.ok) return r.text().then(function(t){ throw new Error("upload " + r.status + " " + t); }); return path; });
  }

  /* Bilder vor dem Hochladen verkleinern (lange Seite max. 2400 px, JPEG).
     Klappt das nicht (z. B. HEIC in manchen Browsern), wird das Original hochgeladen. */
  function shrink(file){
    if (!/^image\/(jpeg|png|webp)$/i.test(file.type) || !window.createImageBitmap) return Promise.resolve({ blob: file, type: file.type, ext: ext(file) });
    return createImageBitmap(file).then(function(bmp){
      var max = 2400, s = Math.min(1, max / Math.max(bmp.width, bmp.height));
      var c = document.createElement("canvas");
      c.width = Math.round(bmp.width * s); c.height = Math.round(bmp.height * s);
      c.getContext("2d").drawImage(bmp, 0, 0, c.width, c.height);
      return new Promise(function(res){ c.toBlob(function(b){ res(b ? { blob: b, type: "image/jpeg", ext: "jpg" } : { blob: file, type: file.type, ext: ext(file) }); }, "image/jpeg", 0.86); });
    }, function(){ return { blob: file, type: file.type, ext: ext(file) }; });
  }
  function ext(file){ var m = /\.([a-z0-9]{2,5})$/i.exec(file.name || ""); return m ? m[1].toLowerCase() : "bin"; }

  function mail(fields, subject, autoresponse){
    var p = {};
    Object.keys(fields).forEach(function(k){ if (fields[k]) p[k] = fields[k]; });
    p._subject = subject; p._captcha = "false"; p._template = "table";
    return fetch(MAIL_ENDPOINT, {
      method: "POST", headers: { "Content-Type": "application/json", "Accept": "application/json" }, body: JSON.stringify(p)
    }).then(function(r){ if(!r.ok) throw new Error("mail"); return true; }, function(){ return false; });
  }

  /* Bestätigungsmail an den Kunden über die Supabase-Funktion "bestaetigung" (Brevo). */
  function confirm(body){
    return fetch(SB_URL + "/functions/v1/bestaetigung", {
      method: "POST", headers: { "Content-Type": "application/json", "apikey": SB_KEY }, body: JSON.stringify(body)
    }).then(function(r){ return r.json(); }).catch(function(){ return { ok: false }; });
  }

  function esc(s){ return (s == null ? "" : String(s)).replace(/[&<>"]/g, function(c){ return { "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;" }[c]; }); }
  function first(name){ name = (name || "").trim(); return name ? name.split(/\s+/)[0] : ""; }

  return { SB_URL: SB_URL, SB_KEY: SB_KEY, uuid: uuid, insert: insert, rpc: rpc, upload: upload, shrink: shrink, mail: mail, confirm: confirm, esc: esc, first: first,
           PREIS: { selbst: "CHF 1'290", begleitet: "CHF 5'400 (CHF 900 beim Unterschreiben, CHF 4'500 am Tag der Beurkundung)" },
           START: { selbst: "CHF 1'290", begleitet: "CHF 900" } };
})();
