/* Shortlist PDF builder – loaded on demand together with jsPDF. */
window.buildShortlistPDF = function (items, o) {
  "use strict";
  // Load any image (webp/png/jpg) and re-encode for jsPDF; returns {d: dataURL, w, h}
  function enc(src, png, maxW) {
    return new Promise(function (ok, bad) {
      var im = new Image(); im.crossOrigin = "anonymous";
      im.onload = function () {
        var w = im.naturalWidth, h = im.naturalHeight, k = maxW && w > maxW ? maxW / w : 1, c = document.createElement("canvas");
        c.width = Math.round(w * k); c.height = Math.round(h * k);
        var g = c.getContext("2d"); if (!png) { g.fillStyle = "#0d0908"; g.fillRect(0, 0, c.width, c.height); }
        g.drawImage(im, 0, 0, c.width, c.height);
        ok({ d: c.toDataURL(png ? "image/png" : "image/jpeg", .82), w: w, h: h });
      };
      im.onerror = function () { bad(new Error("image " + src)); }; im.src = src;
    });
  }
  var J = window.jspdf.jsPDF, W = 960, H = 540, doc = new J({ orientation: "landscape", unit: "pt", format: [W, H], compress: true });
  var N = items.length, per = 15, pages = Math.ceil(N / per), TOT = 1 + N + pages, O = [242, 113, 33];
  var date = new Date().toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
  var unit = o.unitWord(items);
  function white() { doc.setTextColor(255, 255, 255); } function muted() { doc.setTextColor(214, 195, 182); } function orange() { doc.setTextColor(O[0], O[1], O[2]); }
  function label(x, y, a, b) { doc.setFillColor(O[0], O[1], O[2]); doc.rect(x, y - 12, 4, 16, "F"); white(); doc.setFont("helvetica", "normal"); doc.setFontSize(13); doc.text(a, x + 14, y); var w = doc.getTextWidth(a + " "); doc.setFont("helvetica", "bold"); doc.text(b, x + 14 + w, y); }
  function brand(list) { var d = list.some(function (s) { return s.type == "Digital"; }), st = list.some(function (s) { return s.type == "Static"; }); return d && st ? ["Outdoor", "Media"] : st ? ["Static", "Billboards"] : ["Digital LED", "Screens"]; }
  function foot(pg) { muted(); doc.setFont("helvetica", "normal"); doc.setFontSize(10); doc.text("Solutions factory  |  2026", W - 30, H - 20, { align: "right" }); if (pg) doc.text(pg, 30, H - 20); }
  function shade(a) { doc.setGState(new doc.GState({ opacity: a })); doc.setFillColor(13, 9, 8); doc.rect(0, 0, W, H, "F"); doc.setGState(new doc.GState({ opacity: 1 })); }
  var jobs = [enc(o.logo, true), enc(o.bg, false, 1600), enc(o.pdfbg, false, 1600)].concat(items.map(function (s) {
    return Promise.all(s.photos.slice(0, 2).map(function (p) { return enc(o.img + p.m, false, 1400); }));
  }));
  return Promise.all(jobs).then(function (all) {
    var LG = all[0], BG = all[1], PB = all[2], PH = all.slice(3), B = brand(items);
    // cover
    doc.addImage(BG.d, "JPEG", 0, 0, W, H); shade(.45);
    var lw = 190, lh = lw * LG.h / LG.w; doc.addImage(LG.d, "PNG", 70, 70, lw, lh);
    label(70, 90 + lh + 40, B[0], B[1]); white(); doc.setFont("helvetica", "bold"); doc.setFontSize(66); doc.text("SHORTLIST", 66, 90 + lh + 112);
    doc.setFontSize(20); doc.setFont("helvetica", "normal"); doc.setTextColor(234, 219, 208); doc.text(o.plural(N, unit) + "  ·  " + o.faces(items) + " faces  ·  " + date, 70, 90 + lh + 150);
    var areas = []; items.forEach(function (s) { if (areas.indexOf(s.area) < 0) areas.push(s.area); });
    doc.setFontSize(13); muted(); doc.text(doc.splitTextToSize("Areas: " + areas.join(", "), 600), 70, 90 + lh + 180); foot();
    // one page per location
    items.forEach(function (s, n) {
      doc.addPage([W, H], "landscape"); doc.addImage(PB.d, "JPEG", 0, 0, W, H); var b = s.type == "Static" ? ["Static", "Billboards"] : ["Digital LED", "Screens"]; label(30, 40, b[0], b[1]);
      var P = PH[n][0], bx = 30, by = 62, bw = 600, bh = 440, r = Math.min(bw / P.w, bh / P.h), iw = P.w * r, ih = P.h * r;
      doc.addImage(P.d, "JPEG", bx + (bw - iw) / 2, by + (bh - ih) / 2, iw, ih);
      var x = 660, y = 86, cw = 270; orange(); doc.setFont("helvetica", "bold"); doc.setFontSize(10.5); doc.setCharSpace(1.6); doc.text((s.code + "  ·  " + s.area).toUpperCase(), x, y); doc.setCharSpace(0);
      white(); doc.setFontSize(26); var t = doc.splitTextToSize(s.name.toUpperCase(), cw); doc.text(t, x, y + 32); y += 32 + t.length * 28;
      function row(k, v, big) { doc.setDrawColor(90, 70, 60); doc.setLineWidth(.6); doc.line(x, y, x + cw, y); y += 18; muted(); doc.setFont("helvetica", "normal"); doc.setFontSize(8.5); doc.setCharSpace(1.2); doc.text(k.toUpperCase(), x, y); doc.setCharSpace(0); y += big ? 22 : 16; white(); doc.setFont("helvetica", "bold"); doc.setFontSize(big ? 19 : 12); var L2 = doc.splitTextToSize(v, cw); doc.text(L2, x, y); y += (L2.length - 1) * (big ? 22 : 15) + 14; }
      row("Faces", String(s.flab || (s.faces != null ? s.faces : "–")), true);
      if (s.sizes.length) row("Size", s.sizes.join("\n"), s.sizes.length == 1 && s.sizes[0].length < 22);
      if (s.type == "Static") { if (s.mat) row("Material", s.mat, false); if (s.light) row("Lighting", s.light, false); } else if (s.dur) row("Ad duration", s.dur, true);
      if (o.prices) row("Monthly rate", o.priceTxt(s) + (s.price != null ? "  /month, excl. VAT" : ""), false);
      var g = o.gurl(s);
      doc.setDrawColor(90, 70, 60); doc.line(x, y, x + cw, y); y += 18; muted(); doc.setFont("helvetica", "normal"); doc.setFontSize(8.5); doc.setCharSpace(1.2); doc.text("LOCATION", x, y); doc.setCharSpace(0); y += 20;
      if (g) {
        doc.setFillColor(O[0], O[1], O[2]); doc.roundedRect(x, y - 14, 170, 26, 3, 3, "F"); white(); doc.setFont("helvetica", "bold"); doc.setFontSize(11.5); doc.textWithLink("Open in Google Maps  >", x + 12, y + 3, { url: g }); doc.link(x, y - 14, 170, 26, { url: g }); y += 28;
        if (s.lat != null) { muted(); doc.setFont("helvetica", "normal"); doc.setFontSize(9); doc.text(s.lat.toFixed(5) + ", " + s.lon.toFixed(5) + (s.exact ? "" : "  (approximate)"), x, y); }
      } else { white(); doc.setFont("helvetica", "bold"); doc.setFontSize(12); doc.text("Location to be confirmed", x, y); }
      if (PH[n][1]) { var Q = PH[n][1], av = H - 60 - (y + 28), tw = Math.min(140, av * Q.w / Q.h), th2 = tw * Q.h / Q.w;
        if (av >= 50) { doc.addImage(Q.d, "JPEG", x, H - 60 - th2, tw, th2); muted(); doc.setFontSize(8.5); doc.text((s.photos[1].label || "View 2") + (s.photos.length > 2 ? "  (+" + (s.photos.length - 2) + " more online)" : ""), x + tw + 8, H - 60 - th2 + 10); } }
      foot((n + 2) + " / " + TOT);
    });
    // summary
    var rows = items.map(function (s) { var r = [s.code, s.area, s.name, String(s.flab || (s.faces != null ? s.faces : "–")), s.sizes.map(o.dimOf).join(", ")]; if (o.prices) r.push(o.priceTxt(s)); r.push(o.gurl(s)); return r; });
    for (var pg = 0; pg < pages; pg++) {
      doc.addPage([W, H], "landscape"); doc.addImage(PB.d, "JPEG", 0, 0, W, H); label(30, 40, B[0], B[1]); white(); doc.setFont("helvetica", "bold"); doc.setFontSize(30); doc.text("SUMMARY", 30, 92);
      var cols = o.prices ? [30, 92, 210, 420, 470, 640, 800] : [30, 92, 230, 480, 540, 770], hd = o.prices ? ["CODE", "AREA", "NAME", "FACES", "SIZE", "PRICE / MONTH", "MAP"] : ["CODE", "AREA", "NAME", "FACES", "SIZE", "MAP"], y = 128, MC = cols.length - 1;
      muted(); doc.setFontSize(8.5); doc.setCharSpace(1.2); hd.forEach(function (h, c) { doc.text(h, cols[c], y); }); doc.setCharSpace(0); y += 10;
      rows.slice(pg * per, pg * per + per).forEach(function (r) {
        doc.setDrawColor(90, 70, 60); doc.setLineWidth(.5); doc.line(30, y, 930, y); y += 17; doc.setFontSize(10.5);
        r.forEach(function (v, c) { if (c == MC) { if (v) { orange(); doc.setFont("helvetica", "bold"); doc.textWithLink("Google Maps >", cols[c], y, { url: v }); } return; } white(); doc.setFont("helvetica", c == 2 || c == 0 ? "bold" : "normal"); doc.text(doc.splitTextToSize(v, (cols[c + 1] || 930) - cols[c] - 10)[0] || "", cols[c], y); });
        y += 9;
      });
      doc.line(30, y, 930, y);
      if (pg == pages - 1) { y += 26; white(); doc.setFont("helvetica", "bold"); doc.setFontSize(13); doc.text("Total: " + o.plural(N, unit) + "  ·  " + o.faces(items) + " faces" + (o.prices ? "  ·  " + o.totalTxt(items) + ", excl. VAT" : ""), 30, y); }
      foot((N + 2 + pg) + " / " + TOT);
    }
    doc.save("Solutions-Factory-Shortlist.pdf");
  });
};
