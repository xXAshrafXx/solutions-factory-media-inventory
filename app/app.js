/* Solutions Factory – Outdoor media presentation
   Data comes from window.INV (generated from the inventory Excel).
   Heavy libraries (map, PDF) are loaded only when first needed. */
(function () {
"use strict";
var INV = window.INV, ASSET = window.ASSET || {};
function $(i) { return document.getElementById(i); }
window.$ = $;
function E(t) { return String(t == null ? "" : t).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
function nw(t) { var w = String(t).split(" "), l = w.pop(); return (w.length ? E(w.join(" ")) + " " : "") + '<span class="nw">' + E(l) + '<span class="arw"></span></span>'; }
function plural(n, w) { return n + " " + w + (n == 1 ? "" : "s"); }

/* ---------- data ---------- */
var ALLITEMS = INV.items, AREAINFO = INV.areas;               // areas: [{name, short}]
var TYPES = []; ALLITEMS.forEach(function (s) { if (TYPES.indexOf(s.type) < 0) TYPES.push(s.type); });
var MIXED = TYPES.length > 1;
var TYPE = "all";
try { var tq = (location.hash.match(/^#(digital|static)$/) || [])[1]; if (tq && MIXED) TYPE = tq == "digital" ? "Digital" : "Static"; } catch (e) {}
var S = [], AREAS = [], slides = [];
function unitWord(list) { var d = list.some(function (s) { return s.type == "Digital"; }), st = list.some(function (s) { return s.type == "Static"; }); return d && st ? "location" : st ? "billboard" : "screen"; }
function brand(list) { var d = list.some(function (s) { return s.type == "Digital"; }), st = list.some(function (s) { return s.type == "Static"; }); return d && st ? ["Outdoor", "Media"] : st ? ["Static", "Billboards"] : ["Digital LED", "Screens"]; }
function labelHTML(b) { return '<div class="lbl">' + E(b[0]) + " <b>" + E(b[1]) + "</b></div>"; }
function itemBrand(s) { return s.type == "Static" ? ["Static", "Billboards"] : ["Digital LED", "Screens"]; }
function rebuild() {
  S = ALLITEMS.filter(function (s) { return TYPE == "all" || s.type == TYPE; });
  AREAS = AREAINFO.map(function (a) { return a.name; }).filter(function (a) { return S.some(function (s) { return s.area == a; }); });
  slides = [{ t: "cover" }, { t: "over" }];
  AREAS.forEach(function (a) { slides.push({ t: "area", a: a }); ofA(a).forEach(function (i) { slides.push({ t: "screen", i: i }); }); });
  slides.push({ t: "end" });
}
function ofA(a) { var r = []; S.forEach(function (s, i) { if (s.area == a) r.push(i); }); return r; }
function faces(list) { return list.reduce(function (n, s) { return n + (s.faces || 0); }, 0); }
function idxs(ids) { return ids.map(function (i) { return S[i]; }); }
function hasLoc(s) { return s.lat != null && s.lon != null; }
function gurl(s) { return s.link || (hasLoc(s) ? "https://www.google.com/maps/search/?api=1&query=" + s.lat + "," + s.lon : ""); }
function dimOf(z) { var p = z.split(" · "); return p.filter(function (x) { return /m × /.test(x); })[0] || p[0]; }
function pxOf(z) { return z.split(" · ").filter(function (x) { return /px/.test(x); })[0] || ""; }
function sizeHead(s) { return s.sizes.length ? dimOf(s.sizes[0]) : "–"; }
function facesTxt(s) { return s.flab || (s.faces != null ? s.faces : "–"); }
function slideOf(code) { return slides.findIndex(function (x) { return x.t == "screen" && S[x.i].code == code; }); }
function slideArea(a) { return slides.findIndex(function (x) { return x.t == "area" && x.a == a; }); }
function byCode(code) { return ALLITEMS.filter(function (s) { return s.code == code; })[0]; }
function shortName(a) { var f = AREAINFO.filter(function (x) { return x.name == a; })[0]; return f && f.short || a; }

/* images: t = small (thumb), m = large */
function imgT(p) { return ASSET.img + p.t; }
function imgM(p) { return ASSET.img + p.m; }

/* ---------- shortlist (stored by code, survives data updates) ---------- */
var SL = [];
try { SL = JSON.parse(localStorage.getItem("sf-shortlist-v2") || "[]").filter(byCode); } catch (e) {}
function saveSL() { try { localStorage.setItem("sf-shortlist-v2", JSON.stringify(SL)); } catch (e) {} $("sln").textContent = SL.length; pinStars(); }
function inSL(code) { return SL.indexOf(code) > -1; }
function toggleSL(code) { var k = SL.indexOf(code); if (k > -1) SL.splice(k, 1); else SL.push(code); saveSL(); toast(k > -1 ? "Removed from shortlist" : "Added to shortlist (" + SL.length + ")"); return k < 0; }
function slItems() { return SL.map(byCode).filter(Boolean); }
var tt; function toast(m) { var t = $("toast"); if (t) t.remove(); t = document.createElement("div"); t.id = "toast"; t.setAttribute("role", "status"); t.textContent = m; document.body.appendChild(t); clearTimeout(tt); tt = setTimeout(function () { t.remove(); }, 1700); }

/* ---------- lazy loaders ---------- */
var loaded = {};
function loadScript(src) { return loaded[src] || (loaded[src] = new Promise(function (ok, bad) { var s = document.createElement("script"); s.src = src; s.async = true; s.onload = ok; s.onerror = function () { delete loaded[src]; bad(new Error("load " + src)); }; document.head.appendChild(s); })); }
function loadCSS(href) { if (loaded[href]) return; loaded[href] = 1; var l = document.createElement("link"); l.rel = "stylesheet"; l.href = href; document.head.appendChild(l); }
function mapLib() { loadCSS(ASSET.mapcss); return loadScript(ASSET.mapjs); }
function pdfLib() { return loadScript(ASSET.pdfjs); }

/* ---------- map (overview + area slides) ---------- */
var markers = {}, mapReady = null, mapMode = "";
function initMap() {
  if (mapReady) return mapReady;
  mapReady = mapLib().then(function () {
    var m = window.map = L.map("map", { zoomControl: false, zoomSnap: .25, preferCanvas: true }).setView([30.04, 31.24], 10);
    L.control.zoom({ position: "bottomright" }).addTo(m);
    window.addStreets();
    ALLITEMS.forEach(function (s) {
      if (!hasLoc(s)) return;
      var el = document.createElement("div"); el.className = "pin" + (s.type == "Static" ? " st" : "");
      var mk = L.marker([s.lat, s.lon], { icon: L.divIcon({ className: "mk", html: el, iconSize: [0, 0] }), riseOnHover: true, keyboard: false });
      mk.bindTooltip(E(s.code + " · " + s.name), { className: "tip", direction: "top", offset: [0, -10] });
      mk.on("click", function () { var k = slideOf(s.code); if (k > -1) go(k); });
      markers[s.code] = { el: el, m: mk, s: s };
    });
    syncPins(); pinStars();
  }).catch(function () { mapReady = null; var w = $("warn"); if (w) w.style.display = "block"; });
  return mapReady;
}
function syncPins() {
  if (!window.map || !window.L) return;
  var x = slides[cur] || {}, a = x.t == "area" ? x.a : "";
  Object.keys(markers).forEach(function (c) {
    var mk = markers[c], show = TYPE == "all" || mk.s.type == TYPE;
    if (show && !map.hasLayer(mk.m)) mk.m.addTo(map); else if (!show && map.hasLayer(mk.m)) map.removeLayer(mk.m);
    mk.el.classList.toggle("dim", !!a && mk.s.area != a);
  });
}
function pinStars() { Object.keys(markers).forEach(function (c) { markers[c].el.classList.toggle("star", inSL(c)); }); }
function pads() { var mob = innerWidth <= 900; if (mapMode == "full") return mob ? [[30, 170], [30, Math.min(innerHeight * .5, 420)]] : [[480, 110], [80, 110]]; return mob ? [[30, 30], [30, 30]] : [[60, 110], [70, 90]]; }
function fit(list, maxZ) {
  var pts = list.filter(hasLoc).map(function (s) { return [s.lat, s.lon]; });
  if (!pts.length) return; var p = pads(); map.invalidateSize();
  if (pts.length == 1) map.flyTo(pts[0], maxZ || 13, { duration: .9 });
  else map.flyToBounds(pts, { paddingTopLeft: p[0], paddingBottomRight: p[1], maxZoom: maxZ || 13, duration: .9 });
}
function setMap(mode, list, maxZ) {
  var b = document.body; b.classList.remove("m-full", "m-half"); if (mode) b.classList.add("m-" + mode);
  var changed = mode != mapMode; mapMode = mode; clearTimeout(setMap.t); if (!mode) return;
  var wait = changed ? 600 : 0, t0 = Date.now();
  initMap().then(function () { if (mapMode != mode) return; syncPins(); setMap.t = setTimeout(function () { map.invalidateSize(); fit(list, maxZ); }, Math.max(0, wait - (Date.now() - t0))); });
}

/* ---------- photos ---------- */
var phI = 0, curPhoto = null;
function setImg(img, p, big) { img.src = big ? imgM(p) : imgT(p); }
function showPhoto(p) {
  if (curPhoto && curPhoto.m == p.m) return; curPhoto = p;
  var Ls = document.querySelectorAll(".ph"), nx = Ls[phI ^ 1], main = nx.querySelector(".main"), blur = nx.querySelector(".blur");
  blur.src = imgT(p);
  main.onload = main.onerror = function () { if (curPhoto !== p) return; Ls[phI].classList.remove("on"); nx.classList.add("on"); phI ^= 1; main.onload = null; };
  main.src = imgM(p);
  if (main.complete && main.naturalWidth) main.onload();
}
function preload(list) { list.forEach(function (p) { var im = new Image(); im.decoding = "async"; im.src = imgM(p); }); }
function lightbox() {
  if (!curPhoto) return; var x = slides[cur], d = document.createElement("div"); d.id = "lb"; d.setAttribute("role", "dialog");
  d.innerHTML = '<img src="' + imgM(curPhoto) + '" alt=""><button class="ib x">✕ Close</button>' + (x.t == "screen" ? '<div class="cap">' + E(S[x.i].code + " · " + S[x.i].area + " · " + S[x.i].name) + "</div>" : "");
  d.onclick = function () { d.remove(); }; document.body.appendChild(d);
}
document.querySelectorAll(".ph .main").forEach(function (im) { im.onclick = lightbox; }); $("zoomb").onclick = lightbox;

/* ---------- slides ---------- */
var cur = 0;
function chrome(x) {
  var b = document.body; b.className = b.className.replace(/\bs-\w+/g, "").trim(); b.classList.add("s-" + x.t);
  var a = x.t == "area" ? x.a : x.t == "screen" ? S[x.i].area : "";
  [].forEach.call($("areas").children, function (t) { t.classList.toggle("on", t.dataset.a == a); });
  var on = $("areas").querySelector(".on"); if (!on) $("areas").scrollLeft = 0; else try { on.scrollIntoView({ inline: "center", block: "nearest", behavior: "smooth" }); } catch (e) {}
  $("count").textContent = (cur + 1) + " / " + slides.length; $("bar").style.width = ((cur + 1) / slides.length * 100) + "%";
  syncPins();
}
function statsHTML(list, nAreas) {
  return '<div class="stats"><div><b>' + list.length + "</b><span>" + unitWord(list) + "s</span></div><div><b>" + faces(list) + "</b><span>Faces</span></div>" + (nAreas ? "<div><b>" + nAreas + "</b><span>Areas</span></div>" : "") + "</div>";
}
function go(n) {
  cur = Math.max(0, Math.min(slides.length - 1, n)); var x = slides[cur], h = "", u = unitWord(S); chrome(x);
  if (x.t == "cover") { setMap("");
    h = '<div class="hero in"><img class="biglogo" src="' + ASSET.logo + '" alt="Solutions Factory" width="260" height="122">' + labelHTML(brand(S)) +
      '<h1 class="h">' + (u == "screen" ? "Screens" : u == "billboard" ? "Billboards" : "Media") + ' inventory 2026</h1><p>Every ' + (u == "location" ? "outdoor location" : u) + ' in our network, with photos, sizes and Google Maps locations.</p>' + statsHTML(S, AREAS.length) +
      '<div class="cta"><button class="btn pri" data-go="1">Start the tour →</button><button class="btn sec" data-act="all">▦ Browse all ' + u + 's</button></div><div class="hint">Use <kbd>←</kbd> <kbd>→</kbd> to move between slides and <kbd>S</kbd> to shortlist.</div></div>';
    if (!mapReady && "requestIdleCallback" in window) requestIdleCallback(function () { mapLib(); }, { timeout: 4000 });
  }
  if (x.t == "over") { setMap("full", S, 12);
    h = '<div class="card in">' + labelHTML(brand(S)) + '<h2 class="h">' + nw("The network") + "</h2><p>" + plural(S.length, u) + " in " + AREAS.length + " areas. Choose an area, or click any pin on the map.</p><div class=\"legend\">" +
      AREAS.map(function (a) { var l = idxs(ofA(a)); return '<button data-area="' + E(a) + '"><span>' + E(a) + "</span><em>" + plural(l.length, unitWord(l)) + " · " + faces(l) + " faces</em></button>"; }).join("") + "</div></div>";
  }
  if (x.t == "area") { var ids = ofA(x.a), l = idxs(ids); setMap("half", l, 13.5);
    h = '<div class="area in">' + labelHTML(brand(l)) + '<h1 class="h">' + nw(x.a) + "</h1>" + statsHTML(l) + '<div class="ag">' +
      ids.map(function (i) { var s = S[i]; return '<button class="at" data-code="' + E(s.code) + '"><img src="' + imgT(s.photos[0]) + '" alt="" loading="lazy" decoding="async" width="320" height="200">' + (inSL(s.code) ? '<span class="st">★</span>' : "") + "<b>" + E(s.name) + "</b><small>" + E(s.code) + " · " + E(sizeHead(s)) + "</small></button>"; }).join("") + "</div></div>";
    preload(ids.slice(0, 1).map(function (i) { return S[i].photos[0]; }));
  }
  if (x.t == "screen") { setMap(""); var s = S[x.i]; showPhoto(s.photos[0]); panel(x.i);
    var nx = slides[cur + 1]; if (nx && nx.t == "screen") preload([S[nx.i].photos[0]]); else if (nx && nx.t == "area") { var f = ofA(nx.a)[0]; if (f != null) preload([S[f].photos[0]]); }
  }
  if (x.t == "end") { setMap(""); var L2 = slItems(), n = L2.length;
    h = '<div class="hero in"><img class="biglogo" src="' + ASSET.logo + '" alt="Solutions Factory" width="260" height="122"><h1 class="h">Thank you</h1><p>' +
      (n ? "Your shortlist has " + plural(n, unitWord(L2)) + " with " + faces(L2) + " faces. Download it as one PDF to share with your client." : "Which locations fit your campaign? Press ☆ on any of them and it will be added to your shortlist.") +
      '</p><div class="cta">' + (n ? '<button class="btn pri" data-act="pdf">⭳ Download shortlist PDF</button><button class="btn sec" data-act="sl">★ View shortlist</button>' : '<button class="btn pri" data-act="all">▦ Browse all</button>') +
      '<button class="btn sec" data-go="0">↺ Start again</button></div></div>';
  }
  if (x.t != "screen") $("scene").innerHTML = h; else $("scene").innerHTML = "";
}
function panel(i) {
  var s = S[i], ai = ofA(s.area), k = ai.indexOf(i), hd = sizeHead(s), px = s.sizes.length ? pxOf(s.sizes[0]) : "";
  var sub = s.sizes.length > 1 ? "+ " + plural(s.sizes.length - 1, "more size") : (px != hd ? px : "");
  var specs = '<div class="spec"><small>Faces</small><b>' + E(facesTxt(s)) + '</b></div><div class="spec"><small>Size</small><b>' + E(hd) + "</b>" + (sub ? "<i>" + E(sub) + "</i>" : "") + "</div>" +
    (s.sizes.length > 1 ? '<div class="spec wide"><small>All sizes</small><i>' + s.sizes.map(E).join("<br>") + "</i></div>" : "") +
    (s.type == "Static" ? (s.mat ? '<div class="spec wide"><small>Material</small><b>' + E(s.mat) + "</b></div>" : "") + (s.light ? '<div class="spec wide"><small>Lighting</small><b>' + E(s.light) + "</b></div>" : "")
      : (s.dur ? '<div class="spec wide"><small>Ad duration</small><b>' + E(s.dur) + "</b></div>" : ""));
  var th = s.photos.length > 1 ? '<div class="thumbs">' + s.photos.map(function (p, k) { return '<button class="' + (k ? "" : "on") + '" data-k="' + k + '"><img src="' + imgT(p) + '" alt="" decoding="async"><span>' + E(p.label || (k ? "View " + (k + 1) : "Main view")) + "</span></button>"; }).join("") + "</div>" : "";
  var nxt = slides[cur + 1], nh = "";
  if (nxt && nxt.t == "screen") nh = '<button class="upnext" data-go="' + (cur + 1) + '"><img src="' + imgT(S[nxt.i].photos[0]) + '" alt="" loading="lazy"><span><small>Up next</small><b>' + E(S[nxt.i].name) + "</b></span></button>";
  else if (nxt && nxt.t == "area") nh = '<button class="upnext" data-go="' + (cur + 1) + '"><span><small>Up next</small><b>' + E(nxt.a) + " →</b></span></button>";
  var g = gurl(s), loc = hasLoc(s);
  $("panel").innerHTML = '<div class="in" style="display:contents">' + labelHTML(itemBrand(s)) + '<div class="ey">' + E(s.area) + " · " + (k + 1) + " of " + ai.length + '</div><h1 class="h">' + E(s.name) + '</h1><div class="code">' + E(s.code) + "</div><div class=\"specs\">" + specs + "</div>" + th +
    '<div class="acts"><button class="btn ' + (inSL(s.code) ? "on" : "pri") + '" data-star="' + E(s.code) + '">' + (inSL(s.code) ? "★ Shortlisted" : "☆ Shortlist") + "</button>" +
    (g ? '<a class="btn sec" target="_blank" rel="noopener" href="' + E(g) + '">Google Maps ↗</a>' : '<span class="btn sec dis">Location soon</span>') + "</div>" +
    (loc ? '<div class="gmap" id="gm" data-q="' + s.lat + "," + s.lon + '"><button class="off" data-gm="1">📍 Tap to show the location map</button><div class="cap">📍 ' + E(s.area) + "</div></div>" + (s.exact ? "" : '<div class="note">Pin position is approximate.</div>') : "") + nh + "</div>";
  $("panel").scrollTop = 0; clearTimeout(panel.t); if (loc && !MOB.matches) panel.t = setTimeout(loadGM, 600);
}
var MOB = matchMedia("(max-width:900px)");
function loadGM() { var g = $("gm"); if (!g || g.querySelector("iframe")) return; var f = document.createElement("iframe"); f.title = "Google Maps location"; f.loading = "lazy"; f.setAttribute("referrerpolicy", "no-referrer-when-downgrade"); f.src = "https://maps.google.com/maps?q=" + g.dataset.q + "&z=15&hl=en&output=embed"; var o = g.querySelector(".off"); o.textContent = "Loading Google Maps…"; g.insertBefore(f, o.nextSibling); }
function clickAct(e) {
  var b = e.target.closest("button"); if (!b) return; var d = b.dataset;
  if (d.go != null) go(+d.go); else if (d.act == "all") openAll(); else if (d.act == "sl") openSL(); else if (d.act == "pdf") exportPDF();
  else if (d.area) go(slideArea(d.area)); else if (d.code) go(slideOf(d.code));
  else if (d.star) { var on = toggleSL(d.star); b.className = "btn " + (on ? "on" : "pri"); b.textContent = on ? "★ Shortlisted" : "☆ Shortlist"; }
  else if (d.gm) loadGM();
  else if (d.k != null) { var s = S[slides[cur].i]; showPhoto(s.photos[+d.k]); [].forEach.call(b.parentNode.children, function (c) { c.classList.toggle("on", c == b); }); }
}
$("scene").addEventListener("click", clickAct); $("panel").addEventListener("click", clickAct);

/* ---------- top bar ---------- */
function renderTabs() { $("areas").innerHTML = AREAS.map(function (a) { return '<button class="tab" data-a="' + E(a) + '" title="' + E(a) + '">' + E(shortName(a)) + "</button>"; }).join(""); }
$("areas").onclick = function (e) { var a = e.target.dataset.a; if (a) go(slideArea(a)); };
function renderTypes() {
  var t = $("types"); if (!MIXED) { t.hidden = true; return; } t.hidden = false;
  t.innerHTML = [["all", "All"], ["Digital", "Digital"], ["Static", "Static"]].map(function (o) { return '<button data-type="' + o[0] + '" class="' + (TYPE == o[0] ? "on" : "") + '">' + o[1] + "</button>"; }).join("");
}
$("types").onclick = function (e) { var v = e.target.dataset.type; if (!v || v == TYPE) return; TYPE = v; try { history.replaceState(null, "", v == "all" ? location.pathname : "#" + v.toLowerCase()); } catch (er) {} rebuild(); renderTabs(); renderTypes(); go(Math.min(cur, 1)); };
$("logo").onclick = function () { go(0); }; $("pv").onclick = function () { go(cur - 1); }; $("nx").onclick = function () { go(cur + 1); };
function full() { if (!document.documentElement.requestFullscreen) return; document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen().catch(function () {}); }
if (!document.documentElement.requestFullscreen) $("fs").hidden = true; $("fs").onclick = full;
$("hb").onclick = function () { $("help").hidden = false; }; $("help").onclick = function () { this.hidden = true; };

/* ---------- browse all ---------- */
var fA = "";
function grid() {
  var q = $("q").value.trim().toLowerCase(), h = "";
  $("fcs").innerHTML = '<button class="fc' + (fA ? "" : " on") + '" data-f="">All areas</button>' + AREAS.map(function (a) { return '<button class="fc' + (fA == a ? " on" : "") + '" data-f="' + E(a) + '">' + E(shortName(a)) + "</button>"; }).join("");
  AREAS.forEach(function (a) {
    if (fA && fA != a) return;
    var ids = ofA(a).filter(function (i) { var s = S[i]; return (s.code + " " + s.name + " " + a + " " + s.sizes.join(" ") + " " + s.type).toLowerCase().indexOf(q) > -1; }); if (!ids.length) return;
    h += "<h3>" + E(a) + " · " + ids.length + '</h3><div class="g">' + ids.map(function (i) { var s = S[i];
      return '<div class="tile" data-code="' + E(s.code) + '" role="button" tabindex="0"><img loading="lazy" decoding="async" src="' + imgT(s.photos[0]) + '" alt="" width="480" height="270"><button class="st' + (inSL(s.code) ? " on" : "") + '" data-s="' + E(s.code) + '" aria-label="Shortlist" title="Add to shortlist">' + (inSL(s.code) ? "★" : "☆") + '</button><div class="tt"><b>' + E(s.name) + "</b><small>" + E(s.code) + " · " + (s.faces != null ? plural(s.faces, "face") + " · " : "") + E(s.sizes.map(dimOf).join(", ")) + "</small></div></div>"; }).join("") + "</div>";
  });
  $("grid").innerHTML = h || '<div class="empty">Nothing matches.</div>';
}
var qT; $("q").oninput = function () { clearTimeout(qT); qT = setTimeout(grid, 120); };
function openAll() { $("q").value = ""; fA = ""; grid(); $("all").hidden = false; $("grid").scrollTop = 0; }
$("allb").onclick = openAll; $("allx").onclick = function () { $("all").hidden = true; };
$("fcs").onclick = function (e) { var f = e.target.dataset.f; if (f == null) return; fA = f; grid(); };
$("grid").onclick = function (e) { var st = e.target.closest(".st"); if (st) { var on = toggleSL(st.dataset.s); st.classList.toggle("on", on); st.textContent = on ? "★" : "☆"; return; } var t = e.target.closest(".tile"); if (t) { $("all").hidden = true; go(slideOf(t.dataset.code)); } };
$("grid").onkeydown = function (e) { if (e.key == "Enter" && e.target.classList.contains("tile")) e.target.click(); };
$("all").onclick = function (e) { if (e.target == this) this.hidden = true; };

/* ---------- shortlist drawer ---------- */
function renderSL() {
  var L2 = slItems();
  $("slsum").innerHTML = L2.length ? '<b style="color:#fff">' + plural(L2.length, unitWord(L2)) + '</b> · <b style="color:#fff">' + faces(L2) + "</b> faces" : "Nothing shortlisted yet.";
  $("sllist").innerHTML = L2.length ? L2.map(function (s) { return '<div class="it"><img src="' + imgT(s.photos[0]) + '" alt=""><button class="t" data-code="' + E(s.code) + '"><b>' + E(s.name) + "</b><small>" + E(s.code + " · " + s.area + " · " + sizeHead(s)) + '</small></button><button class="x" data-x="' + E(s.code) + '" aria-label="Remove" title="Remove">✕</button></div>'; }).join("")
    : '<div class="empty">Press <b>☆ Shortlist</b> on any location (or the <b>S</b> key) to collect the ones your client likes. Then download them all as one PDF.</div>';
  $("slpdf").disabled = !L2.length; $("slpdf").style.opacity = L2.length ? 1 : .45;
}
function openSL() { renderSL(); $("sl").hidden = false; }
function refresh() { var x = slides[cur]; if (x.t == "screen") panel(x.i); else if (x.t != "over") go(cur); }
$("slb").onclick = openSL; $("slx").onclick = function () { $("sl").hidden = true; };
$("sl").onclick = function (e) { if (e.target == this) this.hidden = true; };
$("sllist").onclick = function (e) { var x = e.target.closest("[data-x]"), t = e.target.closest("[data-code]"); if (x) { toggleSL(x.dataset.x); renderSL(); refresh(); } else if (t) { $("sl").hidden = true; var k = slideOf(t.dataset.code); if (k < 0) { TYPE = "all"; rebuild(); renderTabs(); renderTypes(); k = slideOf(t.dataset.code); } go(k); } };
$("slclr").onclick = function () { if (!SL.length) return; if (!confirm("Remove all " + SL.length + " from the shortlist?")) return; SL = []; saveSL(); renderSL(); refresh(); };
$("slpdf").onclick = exportPDF;
$("slcp").onclick = function () {
  var L2 = slItems(); if (!L2.length) { toast("Shortlist is empty"); return; }
  var txt = "Solutions Factory – Shortlist (" + plural(L2.length, unitWord(L2)) + ", " + faces(L2) + " faces)\n\n" + L2.map(function (s, k) { return (k + 1) + ". " + s.code + " – " + s.area + " – " + s.name + (s.faces != null ? " · " + plural(s.faces, "face") : "") + " · " + s.sizes.join(" / ") + (gurl(s) ? "\n   " + gurl(s) : ""); }).join("\n");
  function ok() { toast("Shortlist copied"); }
  function fb() { var ta = document.createElement("textarea"); ta.value = txt; document.body.appendChild(ta); ta.select(); try { document.execCommand("copy"); ok(); } catch (e) { toast("Copy not allowed here"); } ta.remove(); }
  if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(ok, fb); else fb();
};

/* ---------- shortlist PDF (jsPDF loaded on demand) ---------- */
function exportPDF() {
  var L2 = slItems(); if (!L2.length) { toast("Add locations to the shortlist first"); return; }
  var busy = document.createElement("div"); busy.id = "busy"; busy.textContent = "Preparing PDF…"; document.body.appendChild(busy);
  pdfLib().then(function () { return window.buildShortlistPDF(L2, { logo: ASSET.logo, bg: ASSET.bg, pdfbg: ASSET.pdfbg, img: ASSET.img, gurl: gurl, faces: faces, plural: plural, unitWord: unitWord, dimOf: dimOf }); })
    .then(function () { toast("PDF downloaded"); }, function (e) { console.error(e); toast("Could not create the PDF – check your connection"); })
    .then(function () { busy.remove(); });
}

/* ---------- keys + swipe ---------- */
addEventListener("keydown", function (e) {
  var k = e.key;
  if ($("lb")) { if (k == "Escape" || k == "z" || k == "Z") $("lb").remove(); return; }
  if (!$("all").hidden || !$("sl").hidden || !$("help").hidden) { if (k == "Escape") { $("all").hidden = true; $("sl").hidden = true; $("help").hidden = true; } return; }
  if (e.target.tagName == "INPUT" || e.ctrlKey || e.metaKey || e.altKey) return;
  if (k == "ArrowRight" || k == "PageDown" || k == " ") { e.preventDefault(); go(cur + 1); } else if (k == "ArrowLeft" || k == "PageUp") { e.preventDefault(); go(cur - 1); }
  else if (k == "Home") go(0); else if (k == "End") go(slides.length - 1); else if (k == "f" || k == "F") full(); else if (k == "a" || k == "A") openAll(); else if (k == "?") $("help").hidden = false;
  else if ((k == "s" || k == "S") && slides[cur].t == "screen") { toggleSL(S[slides[cur].i].code); panel(slides[cur].i); }
  else if ((k == "z" || k == "Z") && slides[cur].t == "screen") lightbox();
}, true);
var tx = null, ty = 0;
document.addEventListener("touchstart", function (e) { tx = e.touches.length == 1 && !e.target.closest(".thumbs,.ag,.legend,#mapwrap,.sheet,#top,.gmap,#lb") ? e.touches[0].clientX : null; ty = e.touches[0].clientY; }, { passive: true });
document.addEventListener("touchend", function (e) { if (tx === null) return; var dx = e.changedTouches[0].clientX - tx, dy = e.changedTouches[0].clientY - ty; tx = null; if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) go(cur + (dx < 0 ? 1 : -1)); }, { passive: true });

rebuild(); renderTabs(); renderTypes(); saveSL(); go(0);
window.__go = go; window.__slides = function () { return slides; }; window.__SL = function (a) { SL = a; saveSL(); }; window.__pdf = exportPDF;
})();
