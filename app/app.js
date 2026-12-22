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
try { var tq = (location.search.match(/[?&]type=(digital|static)\b/) || location.hash.match(/^#(digital|static)$/) || [])[1]; if (tq && MIXED) TYPE = tq == "digital" ? "Digital" : "Static"; } catch (e) {}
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
/* ---------- prices: monthly rate (EGP, excl. VAT) from the Excel; one button shows / hides them everywhere.
   The choice is kept in this browser. A link with ?prices=off (or on) sets it for that visit. ---------- */
var PRICES = true;
try { var pv = localStorage.getItem("sf-prices"); if (pv != null) PRICES = pv == "1"; } catch (e) {}
try { var pq = (location.search.match(/[?&]prices=(on|off)\b/) || [])[1]; if (pq) PRICES = pq == "on"; } catch (e) {}
var HASPRICE = ALLITEMS.some(function (s) { return s.price != null; });
function money(n) { return Math.round(n).toLocaleString("en-US") + " EGP"; }
function priceTxt(s) { return s.price != null ? money(s.price) : "On request"; }
function priceSum(list) { var t = 0, miss = 0; list.forEach(function (s) { if (s.price != null) t += s.price; else miss++; }); return { t: t, miss: miss }; }
function totalTxt(list) { var p = priceSum(list); return (p.t ? money(p.t) + " / month" : "On request") + (p.t && p.miss ? " + " + p.miss + " on request" : ""); }
function applyPrices() {
  document.body.classList.toggle("noprice", !PRICES || !HASPRICE);
  var b = $("pb"); if (!b) return; b.hidden = !HASPRICE; b.setAttribute("aria-pressed", PRICES); b.classList.toggle("on", PRICES); $("pbt").textContent = PRICES ? "Prices on" : "Prices off";
}
function togglePrices() { PRICES = !PRICES; try { localStorage.setItem("sf-prices", PRICES ? "1" : "0"); } catch (e) {} applyPrices(); toast(PRICES ? "Prices shown" : "Prices hidden"); }
function slItems() { return SL.map(byCode).filter(Boolean); }
var tt; function toast(m) { var t = $("toast"); if (t) t.remove(); t = document.createElement("div"); t.id = "toast"; t.setAttribute("role", "status"); t.textContent = m; document.body.appendChild(t); clearTimeout(tt); tt = setTimeout(function () { t.remove(); }, 1700); }

/* ---------- map data: ask for the tile index right away (tiny), so the map skips that slow round trip later ---------- */
var TILEJSON = window.fetch ? fetch("https://tiles.openfreemap.org/planet").then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; }) : Promise.resolve(null);
var GLYPHS = /^https?:$/.test(location.protocol) ? location.href.replace(/[?#].*$/, "").replace(/[^/]*$/, "") + "glyphs/{fontstack}/{range}.pbf" : null;

/* ---------- lazy loaders ---------- */
var loaded = {};
function loadScript(src) { return loaded[src] || (loaded[src] = new Promise(function (ok, bad) { var s = document.createElement("script"); s.src = src; s.async = true; s.onload = ok; s.onerror = function () { delete loaded[src]; bad(new Error("load " + src)); }; document.head.appendChild(s); })); }
function loadCSS(href) { if (loaded[href]) return; loaded[href] = 1; var l = document.createElement("link"); l.rel = "stylesheet"; l.href = href; document.head.appendChild(l); }
function mapLib() { loadCSS(ASSET.mapcss); return loadScript(ASSET.mapjs); }
function pdfLib() { return loadScript(ASSET.pdfjs); }

/* ---------- map (overview + area slides): MapLibre GL, vector tiles ----------
   One full-screen map stays behind the overview and area slides; the camera is
   framed around the text panels with padding, so the map never resizes. */
var MAP = null, mapReady = null, mapMode = "", mapShown = false, LISTS = { pts: [], ctx: [] }, hoverId = null, popup = null;
var HOVER = matchMedia("(hover:hover) and (pointer:fine)");
var EMPTY = { type: "FeatureCollection", features: [] };
/* Backup map: MapLibre needs a working, hardware-accelerated WebGL 2. Browsers without it get the lighter
   Leaflet map (app/maplite.js) with the same pins, so every visitor sees a map. Cases covered:
   - no WebGL 2 at all (old browsers, graphics acceleration off, some older phones)
   - WebGL only through a software renderer (no GPU driver, remote desktop, virtual machines): it "works"
     but is so slow that the whole page freezes, so it is treated as no WebGL
   - the browser lost the GPU while the map was open (driver reset, sleep, too many tabs) and did not
     give it back: see watchGL() */
function goodGL2() {
  try {
    if (!window.WebGL2RenderingContext) return false;
    var g = document.createElement("canvas").getContext("webgl2", { failIfMajorPerformanceCaveat: true });
    if (!g) return false;
    var x = g.getExtension("WEBGL_debug_renderer_info"), r = x ? String(g.getParameter(x.UNMASKED_RENDERER_WEBGL)) : "";
    var lose = g.getExtension("WEBGL_lose_context"); if (lose) lose.loseContext();   /* free it: browsers allow only a few */
    return !/swiftshader|llvmpipe|softpipe|software|basic render/i.test(r);
  } catch (e) { return false; }
}
var useLite = /[?&]lite\b/.test(location.search) || !goodGL2(), LITE = null, liteReady = null, liteShown = false;
/* GPU lost while the map is open: give the browser 3 s to restore it, and check the pins came back with it */
function watchGL(m) {
  var t = null;
  m.on("webglcontextlost", function () { clearTimeout(t); t = setTimeout(switchToLite, 3000); });
  m.on("webglcontextrestored", function () {
    clearTimeout(t);
    m.once("idle", function () { if (MAP == m && !m.getSource("pts")) switchToLite(); else pinStars(); });
  });
}
function initLite() {
  if (liteReady) return liteReady; warn(false); loadCSS(ASSET.litecss);
  liteReady = loadScript(ASSET.litejs).then(function () {
    window.SFLite.init({ items: ALLITEMS, click: function (code) { var k = slideOf(code); if (k > -1) go(k); },
      tip: function (s) { return (HOVER.matches ? '<img src="' + imgT(s.photos[0]) + '" alt="">' : "") + "<b>" + E(s.name) + "</b><small>" + E(s.code + " · " + sizeHead(s)) + "</small>"; } });
    return (LITE = window.SFLite);
  }, function () { liteReady = null; warn(true, "The map needs an internet connection."); return null; });
  return liteReady;
}
function switchToLite() {
  if (useLite && liteReady) return; useLite = true;
  try { if (popup) popup.remove(); if (MAP) MAP.remove(); } catch (e) {} MAP = null; popup = null; hoverId = null; var c = $("map"); c.innerHTML = ""; c.className = "";
  if (mapMode) setMap(mapMode, LISTS.pts, setMap.z, LISTS.ctx); else initLite();
}
function warn(on, msg) { var w = $("warn"); if (!w) return; if (msg) w.textContent = msg; w.style.display = on ? "block" : "none"; }
function feats(list) {
  return { type: "FeatureCollection", features: list.filter(hasLoc).map(function (s) {
    return { type: "Feature", id: ALLITEMS.indexOf(s), geometry: { type: "Point", coordinates: [s.lon, s.lat] }, properties: { code: s.code, star: inSL(s.code) ? 1 : 0 } }; }) };
}
function newMap(container, opts, tj) {
  var o = { container: container, style: window.SF_MAP_STYLE(tj, GLYPHS), refreshExpiredTiles: false, center: [31.24, 30.04], zoom: 9, minZoom: 4.5, maxZoom: 18, maxBounds: [[20, 18], [42, 35]],
    dragRotate: false, pitchWithRotate: false, touchPitch: false, attributionControl: { compact: true }, fadeDuration: 150 };
  for (var k in opts) o[k] = opts[k];
  var m = new maplibregl.Map(o); m.touchZoomRotate.disableRotation(); m.keyboard.disableRotation();
  m.on("error", function (e) { var t = String(e && e.error && (e.error.message || e.error) || ""); if (/fetch|network|ajax|load/i.test(t)) warn(true, "The map needs an internet connection."); });
  return m;
}
function pinPaint(big) {
  return { "circle-radius": ["interpolate", ["linear"], ["zoom"], 8, big ? 7 : 5.5, 14, big ? 10 : 8],
    "circle-color": ["case", ["==", ["get", "star"], 1], "#ffffff", "#f27121"], "circle-stroke-width": ["interpolate", ["linear"], ["zoom"], 8, 2, 14, 3],
    "circle-stroke-color": ["case", ["==", ["get", "star"], 1], "#f27121", "#ffffff"] };
}
function initMap() {
  if (mapReady) return mapReady;
  mapReady = Promise.all([mapLib(), TILEJSON]).then(function (r) {
    return new Promise(function (ok, bad) {
      var m; try { m = newMap("map", {}, r[1]); } catch (e) { bad(e); return; }
      m.on("error", function (e) { var t = String(e && e.error && (e.error.message || e.error) || ""); if (/webgl/i.test(t)) bad(e); });
      m.addControl(new maplibregl.NavigationControl({ showCompass: false }), "bottom-right");
      watchGL(m);
      m.on("load", function () {
        m.addSource("ctx", { type: "geojson", data: EMPTY });
        m.addSource("pts", { type: "geojson", data: EMPTY, cluster: true, clusterRadius: 40, clusterMaxZoom: 11 });
        m.addLayer({ id: "ctx", type: "circle", source: "ctx", paint: { "circle-radius": ["interpolate", ["linear"], ["zoom"], 8, 3, 14, 5], "circle-color": "#f27121", "circle-opacity": .35, "circle-stroke-width": 1, "circle-stroke-color": "#fff", "circle-stroke-opacity": .3 } });
        m.addLayer({ id: "cl-halo", type: "circle", source: "pts", filter: ["has", "point_count"], paint: { "circle-color": "#f27121", "circle-opacity": .22, "circle-radius": ["step", ["get", "point_count"], 24, 10, 29, 25, 35] } });
        m.addLayer({ id: "cl", type: "circle", source: "pts", filter: ["has", "point_count"], paint: { "circle-color": "#f27121", "circle-radius": ["step", ["get", "point_count"], 16, 10, 20, 25, 25], "circle-stroke-width": 2.5, "circle-stroke-color": "#fff" } });
        m.addLayer({ id: "cl-n", type: "symbol", source: "pts", filter: ["has", "point_count"], layout: { "text-field": ["get", "point_count_abbreviated"], "text-font": ["Noto Sans Bold"], "text-size": 13, "text-allow-overlap": true, "text-ignore-placement": true }, paint: { "text-color": "#fff" } });
        m.addLayer({ id: "pt-halo", type: "circle", source: "pts", filter: ["!", ["has", "point_count"]], paint: { "circle-color": "#f27121", "circle-opacity": ["case", ["boolean", ["feature-state", "hover"], false], .35, 0], "circle-radius": 20, "circle-opacity-transition": { duration: 150 } } });
        m.addLayer({ id: "pt", type: "circle", source: "pts", filter: ["!", ["has", "point_count"]], paint: pinPaint(true) });
        m.addLayer({ id: "pt-label", type: "symbol", source: "pts", minzoom: 12.5, filter: ["!", ["has", "point_count"]],
          layout: { "text-field": ["get", "code"], "text-font": ["Noto Sans Bold"], "text-size": 11, "text-offset": [0, 1.25], "text-anchor": "top", "text-optional": true, "text-padding": 2 },
          paint: { "text-color": "#fff", "text-halo-color": "#0d0908", "text-halo-width": 1.6 } });
        ["pt", "ctx"].forEach(function (id) {
          m.on("click", id, function (e) { var f = e.features[0]; if (!f) return; var k = slideOf(f.properties.code); if (k > -1) go(k); });
          m.on("mousemove", id, function (e) { var f = e.features[0]; if (f) hoverPin(f, id == "pt"); });
          m.on("mouseleave", id, function () { hoverPin(null); });
        });
        m.on("click", "cl", function (e) {
          var f = e.features[0]; if (!f) return;
          Promise.resolve(m.getSource("pts").getClusterExpansionZoom(f.properties.cluster_id)).then(function (z) { m.easeTo({ center: f.geometry.coordinates, zoom: Math.min(z + .4, 16), duration: 700 }); });
        });
        m.on("mouseenter", "cl", function () { m.getCanvas().style.cursor = "pointer"; });
        m.on("mouseleave", "cl", function () { m.getCanvas().style.cursor = ""; });
        m.once("idle", function () { warn(false); collapseAttrib(m); });
        ok(m);
      });
    });
  }).then(function (m) { if (useLite) { try { m.remove(); } catch (e) {} return null; } return (MAP = m); }, function (e) {
    console.error(e); mapReady = null;
    if (window.maplibregl) { switchToLite(); return null; }
    warn(true, "The map needs an internet connection."); return null;
  });
  return mapReady;
}
function collapseAttrib(m) { var a = m.getContainer().querySelector(".maplibregl-ctrl-attrib"); if (a) a.classList.remove("maplibregl-compact-show"); }
function hoverPin(f, inFocus) {
  var m = MAP; if (!m) return;
  if (hoverId != null) m.setFeatureState({ source: "pts", id: hoverId }, { hover: false });
  hoverId = f && inFocus ? f.id : null;
  if (hoverId != null) m.setFeatureState({ source: "pts", id: hoverId }, { hover: true });
  m.getCanvas().style.cursor = f ? "pointer" : "";
  if (!HOVER.matches) return;
  if (!f) { if (popup) popup.remove(); return; }
  var s = byCode(f.properties.code); if (!s) return;
  if (!popup) popup = new maplibregl.Popup({ closeButton: false, closeOnClick: false, offset: 16, className: "tip", maxWidth: "260px" });
  if (popup._code != s.code) { popup._code = s.code; popup.setHTML('<img src="' + imgT(s.photos[0]) + '" alt=""><b>' + E(s.name) + "</b><small>" + E(s.code + " · " + sizeHead(s)) + "</small>"); }
  popup.setLngLat(f.geometry.coordinates).addTo(m);
}
function hidePopup() { if (popup) popup.remove(); if (MAP) hoverPin(null); }
function pinStars() {
  if (LITE) LITE.show(LISTS.pts, LISTS.ctx, inSL);
  if (MAP) { MAP.getSource("pts").setData(feats(LISTS.pts)); MAP.getSource("ctx").setData(feats(LISTS.ctx)); }
}
/* camera padding = the part of the screen not covered by the top bar, nav and text panel */
function pads() {
  var mp = $("map"), W = mp.clientWidth || innerWidth, H = mp.clientHeight || innerHeight, p = { top: $("top").getBoundingClientRect().bottom + 24, bottom: MOB.matches ? $("nav").offsetHeight + 28 : 96, left: 50, right: 70 };
  var o = $("scene").querySelector(".card,.area");
  if (o) { var r = o.getBoundingClientRect();
    if (r.width < W * .7) p.left = r.right + 50;
    else if (r.top + r.height / 2 < H / 2) p.top = Math.max(p.top, r.bottom + 28);
    else p.bottom = Math.max(p.bottom, H - r.top + 28); }
  var ex = p.left + p.right - (W - 120); if (ex > 0) { p.left -= ex; }
  ex = p.top + p.bottom - (H - 120); if (ex > 0) { var t = p.top + p.bottom; p.top -= ex * p.top / t; p.bottom -= ex * p.bottom / t; }
  return p;
}
function fit(m, list, maxZ) {
  var pts = list.filter(hasLoc); if (!pts.length) return;
  var b = new maplibregl.LngLatBounds(); pts.forEach(function (s) { b.extend([s.lon, s.lat]); });
  var cam = m.cameraForBounds(b, { padding: pads(), maxZoom: maxZ || 13 }); if (!cam) return;
  if (!mapShown || reduced()) { m.jumpTo(cam); mapShown = true; return; }
  var far = Math.abs(m.getZoom() - cam.zoom) > 3;
  m.flyTo({ center: cam.center, zoom: cam.zoom, bearing: 0, duration: far ? 1700 : 1100, curve: 1.3, essential: true });
}
/* Build the map in the background (hidden) while the visitor reads the cover, already framed on the
   overview, so its tiles are downloaded before "Start the tour" is clicked. */
function warmMap() {
  if (warmMap.done) return; warmMap.done = 1;
  var start = function () {
    if (useLite) { initLite(); return; }
    mapLib().then(function () { if (window.maplibregl && maplibregl.prewarm) maplibregl.prewarm(); return initMap(); }).then(function (m) {
      if (!m || mapMode || mapShown) return;
      LISTS = { pts: S, ctx: [] }; pinStars();
      var b = new maplibregl.LngLatBounds(); S.filter(hasLoc).forEach(function (s) { b.extend([s.lon, s.lat]); });
      var mp = $("map"), W = mp.clientWidth, H = mp.clientHeight, mob = MOB.matches;
      var pad = mob ? { top: $("top").offsetHeight + 24, bottom: Math.min(H * .4, 260) + 28, left: 40, right: 40 } : { top: 90, bottom: 96, left: Math.min(486, W * .4), right: 70 };
      var cam = m.cameraForBounds(b, { padding: pad, maxZoom: 12 }); if (cam) m.jumpTo(cam);
    }).catch(function () {});
  };
  if (document.readyState == "complete") setTimeout(start, 300); else addEventListener("load", function () { setTimeout(start, 300); });
}
function reduced() { return matchMedia("(prefers-reduced-motion:reduce)").matches; }
function setMap(mode, list, maxZ, ctx) {
  var b = document.body; b.classList.remove("m-full", "m-half"); if (mode) b.classList.add("m-" + mode);
  mapMode = mode; var token = setMap.n = (setMap.n || 0) + 1;
  if (!mode) { hidePopup(); return; }
  LISTS = { pts: list, ctx: ctx || [] }; setMap.z = maxZ;
  if (useLite) {
    initLite().then(function (L2) {
      if (!L2 || token != setMap.n) return; L2.show(list, ctx || [], inSL);
      requestAnimationFrame(function () { if (token == setMap.n) { L2.fit(list, maxZ, pads(), liteShown && !reduced()); liteShown = true; } });
    });
    return;
  }
  initMap().then(function (m) {
    if (!m || token != setMap.n) return;
    hidePopup(); pinStars();
    requestAnimationFrame(function () { if (token == setMap.n) fit(m, list, maxZ); });
  });
}
function hoverCode(code, on) { /* area-slide tile <-> pin highlight */
  if (LITE) { LITE.hover(code, on); return; }
  if (!MAP) return; var s = byCode(code); if (!s || !hasLoc(s)) return;
  hoverPin(on ? { id: ALLITEMS.indexOf(s), properties: { code: code }, geometry: { coordinates: [s.lon, s.lat] } } : null, true);
}

/* ---------- Google Maps view inside the screen panel ---------- */
function loadGM(s) {
  var g = $("gm"); if (!g || g.querySelector("iframe")) return;
  var f = document.createElement("iframe"); f.title = "Google Maps – " + s.name; f.allowFullscreen = true;
  f.setAttribute("referrerpolicy", "no-referrer-when-downgrade");
  f.onload = function () { g.classList.add("ready"); };
  f.src = "https://maps.google.com/maps?q=" + s.lat + "," + s.lon + "&z=15&hl=en&output=embed"; /* same link as the original site: shows the red pin */
  g.insertBefore(f, g.firstChild);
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
/* full-screen photo viewer, with previous / next when a location has several photos */
var lbK = 0;
function lightbox() {
  var x = slides[cur]; if (!curPhoto || x.t != "screen") return; var s = S[x.i], ps = s.photos;
  lbK = Math.max(0, ps.indexOf(curPhoto));
  var d = document.createElement("div"); d.id = "lb"; d.setAttribute("role", "dialog"); d.setAttribute("aria-modal", "true"); d.setAttribute("aria-label", "Photo viewer");
  d.innerHTML = '<img alt="">' + '<button class="ib x" data-lb="x" aria-label="Close">✕ <span class="w">Close</span></button>' +
    (ps.length > 1 ? '<button class="ib lbn pv" data-lb="-1" aria-label="Previous photo">←</button><button class="ib lbn nx" data-lb="1" aria-label="Next photo">→</button>' : "") +
    '<div class="cap"><b>' + E(s.code + " · " + s.name) + '</b><span></span></div>';
  d.onclick = function (e) { var b = e.target.closest("[data-lb]"); if (b && b.dataset.lb != "x") { lbStep(+b.dataset.lb); return; } if (e.target.tagName != "IMG") closeLB(); };
  document.body.appendChild(d); lbShow(); d.querySelector(".x").focus();
}
function lbShow() { var d = $("lb"); if (!d) return; var s = S[slides[cur].i], p = s.photos[lbK]; d.querySelector("img").src = imgM(p); d.querySelector(".cap span").textContent = (p.label || "") + (s.photos.length > 1 ? (p.label ? " · " : "") + (lbK + 1) + " / " + s.photos.length : ""); }
function lbStep(n) { var s = S[slides[cur].i], L = s.photos.length; if (L < 2) return; lbK = (lbK + n + L) % L; lbShow(); selectPhoto(lbK); }
function closeLB() { var d = $("lb"); if (d) d.remove(); var z = $("zoomb"); if (z) z.focus({ preventScroll: true }); }
function selectPhoto(k) { var s = S[slides[cur].i]; showPhoto(s.photos[k]); var th = $("panel").querySelectorAll(".thumbs button"); [].forEach.call(th, function (c, j) { c.classList.toggle("on", j == k); c.setAttribute("aria-pressed", j == k); }); }
document.querySelectorAll(".ph .main").forEach(function (im) { im.onclick = lightbox; }); $("zoomb").onclick = lightbox;

/* ---------- slides ---------- */
var cur = 0;
var MOB = matchMedia("(max-width:900px)");
function chrome(x) {
  var b = document.body; b.className = b.className.replace(/\bs-\w+/g, "").trim(); b.classList.add("s-" + x.t);
  var a = x.t == "area" ? x.a : x.t == "screen" ? S[x.i].area : "";
  [].forEach.call($("areas").children, function (t) { var on = t.dataset.a == a; t.classList.toggle("on", on); if (on) t.setAttribute("aria-current", "true"); else t.removeAttribute("aria-current"); });
  var bar = $("areas"), on = bar.querySelector(".on");
  if (!on) bar.scrollTo({ left: 0, behavior: "smooth" });
  else bar.scrollTo({ left: on.offsetLeft - (bar.clientWidth - on.offsetWidth) / 2, behavior: "smooth" }); /* never scrolls the page itself */
  $("count").textContent = (cur + 1) + " / " + slides.length; $("bar").style.width = ((cur + 1) / slides.length * 100) + "%";
  $("pv").disabled = cur == 0; $("nx").disabled = cur == slides.length - 1;
  setHash(x);
}
/* address bar keeps the current slide, so a link or a refresh opens the same place */
function setHash(x) {
  var h = x.t == "screen" ? "#/" + S[x.i].code : x.t == "area" ? "#/area/" + encodeURIComponent(x.a) : x.t == "over" ? "#/map" : x.t == "end" ? "#/end" : "";
  var q = TYPE == "all" ? "" : "?type=" + TYPE.toLowerCase();
  try { if (location.search + location.hash != q + h) history.replaceState(null, "", location.pathname + q + h); } catch (e) {}
}
function slideFromHash() {
  var h = decodeURIComponent(location.hash.replace(/^#\/?/, ""));
  if (!h) return 0; if (h == "map") return 1; if (h == "end") return slides.length - 1;
  if (h.indexOf("area/") == 0) { var a = slideArea(h.slice(5)); return a > -1 ? a : 0; }
  var k = slideOf(h); if (k < 0 && byCode(h) && TYPE != "all") { TYPE = "all"; rebuild(); renderTabs(); renderTypes(); k = slideOf(h); }
  return k > -1 ? k : 0;
}
function statsHTML(list, nAreas) {
  return '<div class="stats"><div><b>' + list.length + "</b><span>" + unitWord(list) + "s</span></div><div><b>" + faces(list) + "</b><span>Faces</span></div>" + (nAreas ? "<div><b>" + nAreas + "</b><span>Areas</span></div>" : "") + "</div>";
}
function go(n) {
  if (isNaN(n) || n < 0 || n >= slides.length) return;
  var prev = cur; cur = Math.max(0, Math.min(slides.length - 1, n)); var x = slides[cur], h = "", u = unitWord(S); chrome(x);
  document.body.classList.toggle("back", cur < prev);
  if (x.t == "cover") { setMap("");
    h = '<div class="hero in"><img class="biglogo" src="' + ASSET.logo + '" alt="Solutions Factory" width="260" height="122">' + labelHTML(brand(S)) +
      '<h1 class="h">' + (u == "screen" ? "Screens" : u == "billboard" ? "Billboards" : "Media") + ' inventory 2026</h1><p>Every ' + (u == "location" ? "outdoor location" : u) + ' in our network, with photos, sizes and map locations.</p>' + statsHTML(S, AREAS.length) +
      '<div class="cta"><button class="btn pri" data-go="1">Start the tour <span aria-hidden="true">→</span></button><button class="btn sec" data-act="all">▦ Browse all ' + u + 's</button></div><div class="hint">Use <kbd>←</kbd> <kbd>→</kbd> to move between slides and <kbd>S</kbd> to shortlist.</div></div>';
    warmMap();
  }
  if (x.t == "over") { setMap("full", S, 12);
    h = '<div class="card in">' + labelHTML(brand(S)) + '<h2 class="h">' + nw("The network") + "</h2><p>" + plural(S.length, u) + " in " + AREAS.length + " areas. Choose an area, or click a pin on the map.</p><div class=\"legend\">" +
      AREAS.map(function (a) { var l = idxs(ofA(a)); return '<button data-area="' + E(a) + '"><span>' + E(a) + "</span><em>" + plural(l.length, unitWord(l)) + " · " + faces(l) + " faces</em></button>"; }).join("") + "</div></div>";
  }
  if (x.t == "area") { var ids = ofA(x.a), l = idxs(ids); setMap("half", l, 14, S.filter(function (s) { return s.area != x.a; }));
    h = '<div class="area in">' + labelHTML(brand(l)) + '<h1 class="h">' + nw(x.a) + "</h1>" + statsHTML(l) + '<div class="ag">' +
      ids.map(function (i) { var s = S[i]; return '<button class="at" data-code="' + E(s.code) + '"><img src="' + imgT(s.photos[0]) + '" alt="" loading="lazy" decoding="async" width="320" height="200">' + (inSL(s.code) ? '<span class="st" aria-label="Shortlisted">★</span>' : "") + "<b>" + E(s.name) + "</b><small>" + E(s.code) + " · " + E(sizeHead(s)) + '</small><em class="pr">' + E(priceTxt(s)) + "</em></button>"; }).join("") + "</div></div>";
    preload(ids.slice(0, 1).map(function (i) { return S[i].photos[0]; }));
  }
  if (x.t == "screen") { setMap(""); var s = S[x.i]; showPhoto(s.photos[0]); panel(x.i);
    var nx = slides[cur + 1]; if (nx && nx.t == "screen") preload([S[nx.i].photos[0]]); else if (nx && nx.t == "area") { var f = ofA(nx.a)[0]; if (f != null) preload([S[f].photos[0]]); }
  }
  if (x.t == "end") { setMap(""); var L2 = slItems(), n = L2.length;
    h = '<div class="hero in"><img class="biglogo" src="' + ASSET.logo + '" alt="Solutions Factory" width="260" height="122"><h1 class="h">Thank you</h1><p>' +
      (n ? "Your shortlist has " + plural(n, unitWord(L2)) + " with " + faces(L2) + " faces" + '<span class="pr">, ' + E(totalTxt(L2)) + " excl. VAT</span>" + ". Download it as one PDF to share with your client." : "Which locations fit your campaign? Press ☆ on any of them and it will be added to your shortlist.") +
      '</p><div class="cta">' + (n ? '<button class="btn pri" data-act="pdf">⭳ Download shortlist PDF</button><button class="btn sec" data-act="sl">★ View shortlist</button>' : '<button class="btn pri" data-act="all">▦ Browse all</button>') +
      '<button class="btn sec" data-go="0">↺ Start again</button></div></div>';
  }
  $("scene").innerHTML = x.t != "screen" ? h : "";
  var ag = $("scene").querySelector(".ag"); if (ag) ag.scrollTop = 0;
}
function starBtn(code) { var on = inSL(code); return '<button class="btn ' + (on ? "on" : "pri") + '" data-star="' + E(code) + '" aria-pressed="' + on + '">' + (on ? "★ Shortlisted" : "☆ Add to shortlist") + "</button>"; }
function panel(i) {
  var s = S[i], ai = ofA(s.area), k = ai.indexOf(i), hd = sizeHead(s), px = s.sizes.length ? pxOf(s.sizes[0]) : "";
  var sub = s.sizes.length > 1 ? "+ " + plural(s.sizes.length - 1, "more size") : (px != hd ? px : "");
  var specs = '<div class="spec"><small>Faces</small><b>' + E(facesTxt(s)) + '</b></div><div class="spec"><small>Size</small><b>' + E(hd) + "</b>" + (sub ? "<i>" + E(sub) + "</i>" : "") + "</div>" +
    (s.sizes.length > 1 ? '<div class="spec wide"><small>All sizes</small><i>' + s.sizes.map(E).join("<br>") + "</i></div>" : "") +
    (s.type == "Static" ? (s.mat ? '<div class="spec wide"><small>Material</small><b>' + E(s.mat) + "</b></div>" : "") + (s.light ? '<div class="spec wide"><small>Lighting</small><b>' + E(s.light) + "</b></div>" : "")
      : (s.dur ? '<div class="spec wide"><small>Ad duration</small><b>' + E(s.dur) + "</b></div>" : "")) +
    (HASPRICE ? '<div class="spec wide pr"><small>Monthly rate</small><b>' + E(priceTxt(s)) + "</b>" + (s.price != null ? "<i>per month · excl. VAT</i>" : "") + "</div>" : "");
  var th = s.photos.length > 1 ? '<div class="thumbs">' + s.photos.map(function (p, k) { return '<button class="' + (k ? "" : "on") + '" data-k="' + k + '" aria-pressed="' + !k + '" aria-label="Photo ' + (k + 1) + '"><img src="' + imgT(p) + '" alt="" decoding="async"><span>' + E(p.label || (k ? "View " + (k + 1) : "Main view")) + "</span></button>"; }).join("") + "</div>" : "";
  var nxt = slides[cur + 1], nh = "";
  if (nxt && nxt.t == "screen") nh = '<button class="upnext" data-go="' + (cur + 1) + '"><img src="' + imgT(S[nxt.i].photos[0]) + '" alt="" loading="lazy"><span><small>Up next</small><b>' + E(S[nxt.i].name) + '</b></span><i aria-hidden="true">→</i></button>';
  else if (nxt && nxt.t == "area") nh = '<button class="upnext" data-go="' + (cur + 1) + '"><span><small>Up next · new area</small><b>' + E(nxt.a) + '</b></span><i aria-hidden="true">→</i></button>';
  var g = gurl(s), loc = hasLoc(s);
  $("panel").innerHTML = '<div class="in" style="display:contents">' + labelHTML(itemBrand(s)) + '<div class="ey">' + E(s.area) + " · " + (k + 1) + " of " + ai.length + '</div><h1 class="h">' + E(s.name) + '</h1><div class="code">' + E(s.code) + "</div><div class=\"specs\">" + specs + "</div>" + th +
    '<div class="acts">' + starBtn(s.code) +
    (g ? '<a class="btn sec" target="_blank" rel="noopener" href="' + E(g) + '">Google Maps <span aria-hidden="true">↗</span></a>' : '<span class="btn sec dis">Location soon</span>') + "</div>" +
    (loc ? '<div class="gmap" id="gm"><div class="cap">📍 ' + E(s.area) + '</div><div class="gload">Loading Google Maps…</div></div>' + (s.exact ? "" : '<div class="note">Pin position is approximate.</div>') : "") + nh + "</div>";
  $("panel").scrollTop = 0; clearTimeout(panel.t);
  if (loc) panel.t = setTimeout(function () { loadGM(s); }, 350); /* short delay: quick slide-flipping does not load every map */
}
function clickAct(e) {
  var b = e.target.closest("button"); if (!b) return; var d = b.dataset;
  if (d.go != null) go(+d.go); else if (d.act == "all") openAll(); else if (d.act == "sl") openSL(); else if (d.act == "pdf") exportPDF();
  else if (d.area) go(slideArea(d.area)); else if (d.code) go(slideOf(d.code));
  else if (d.star) { toggleSL(d.star); b.outerHTML = starBtn(d.star); }
  else if (d.k != null) selectPhoto(+d.k);
}
$("scene").addEventListener("click", clickAct); $("panel").addEventListener("click", clickAct);
$("scene").addEventListener("mouseover", function (e) { var t = e.target.closest(".at"); if (t && !t.contains(e.relatedTarget)) hoverCode(t.dataset.code, true); });
$("scene").addEventListener("mouseout", function (e) { var t = e.target.closest(".at"); if (t && !t.contains(e.relatedTarget)) hoverCode(t.dataset.code, false); });

/* ---------- top bar ---------- */
function renderTabs() { $("areas").innerHTML = AREAS.map(function (a) { return '<button class="tab" data-a="' + E(a) + '" title="' + E(a) + '">' + E(shortName(a)) + "</button>"; }).join(""); }
$("areas").onclick = function (e) { var a = e.target.dataset.a; if (a) go(slideArea(a)); };
function renderTypes() {
  var t = $("types"); if (!MIXED) { t.hidden = true; return; } t.hidden = false;
  t.innerHTML = [["all", "All"], ["Digital", "Digital"], ["Static", "Static"]].map(function (o) { return '<button data-type="' + o[0] + '" class="' + (TYPE == o[0] ? "on" : "") + '">' + o[1] + "</button>"; }).join("");
}
$("types").onclick = function (e) { var v = e.target.dataset.type; if (!v || v == TYPE) return; TYPE = v; rebuild(); renderTabs(); renderTypes(); go(Math.min(cur, 1)); };
$("logo").onclick = function () { go(0); }; $("pv").onclick = function () { go(cur - 1); }; $("nx").onclick = function () { go(cur + 1); };
function full() { if (!document.documentElement.requestFullscreen) return; document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen().catch(function () {}); }
if (!document.documentElement.requestFullscreen) $("fs").hidden = true; $("fs").onclick = full;
/* overlays: remember what had focus, move focus inside, give it back on close */
var lastFocus = null;
function openSheet(id, focusSel) { lastFocus = document.activeElement; $(id).hidden = false; var f = $(id).querySelector(focusSel || "button"); if (f) setTimeout(function () { f.focus({ preventScroll: true }); }, 30); }
function closeSheets() { var was = ["all", "sl", "help"].some(function (i) { return !$(i).hidden; }); ["all", "sl", "help"].forEach(function (i) { $(i).hidden = true; }); if (was) { refresh(); if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true }); } }
$("pb").onclick = togglePrices; applyPrices();
$("hb").onclick = function () { openSheet("help"); }; $("help").onclick = closeSheets;

/* ---------- browse all ---------- */
var fA = "";
function grid() {
  var q = $("q").value.trim().toLowerCase(), h = "";
  $("fcs").innerHTML = '<button class="fc' + (fA ? "" : " on") + '" data-f="">All areas</button>' + AREAS.map(function (a) { return '<button class="fc' + (fA == a ? " on" : "") + '" data-f="' + E(a) + '">' + E(shortName(a)) + "</button>"; }).join("");
  AREAS.forEach(function (a) {
    if (fA && fA != a) return;
    var ids = ofA(a).filter(function (i) { var s = S[i]; return (s.code + " " + s.name + " " + a + " " + s.sizes.join(" ") + " " + s.type).toLowerCase().indexOf(q) > -1; }); if (!ids.length) return;
    h += "<h3>" + E(a) + " · " + ids.length + '</h3><div class="g">' + ids.map(function (i) { var s = S[i];
      return '<div class="tile" data-code="' + E(s.code) + '" role="button" tabindex="0"><img loading="lazy" decoding="async" src="' + imgT(s.photos[0]) + '" alt="" width="480" height="270"><button class="st' + (inSL(s.code) ? " on" : "") + '" data-s="' + E(s.code) + '" aria-label="Shortlist ' + E(s.name) + '" aria-pressed="' + inSL(s.code) + '" title="Add to shortlist">' + (inSL(s.code) ? "★" : "☆") + '</button><div class="tt"><b>' + E(s.name) + "</b><small>" + E(s.code) + " · " + (s.faces != null ? plural(s.faces, "face") + " · " : "") + E(s.sizes.map(dimOf).join(", ")) + '</small><em class="pr">' + E(priceTxt(s)) + "</em></div></div>"; }).join("") + "</div>";
  });
  $("grid").innerHTML = h || '<div class="empty">No locations match “' + E(q) + '”' + (fA ? " in " + E(fA) : "") + '.</div>';
}
var qT; $("q").oninput = function () { clearTimeout(qT); qT = setTimeout(grid, 120); };
function openAll() { $("q").value = ""; fA = ""; grid(); openSheet("all", MOB.matches ? "#allx" : "#q"); $("grid").scrollTop = 0; }
$("allb").onclick = openAll; $("allx").onclick = closeSheets;
$("fcs").onclick = function (e) { var f = e.target.dataset.f; if (f == null) return; fA = f; grid(); };
$("grid").onclick = function (e) { var st = e.target.closest(".st"); if (st) { var on = toggleSL(st.dataset.s); st.classList.toggle("on", on); st.textContent = on ? "★" : "☆"; st.setAttribute("aria-pressed", on); return; } var t = e.target.closest(".tile"); if (t) { closeSheets(); go(slideOf(t.dataset.code)); } };
$("grid").onkeydown = function (e) { if ((e.key == "Enter" || e.key == " ") && e.target.classList.contains("tile")) { e.preventDefault(); e.target.click(); } };
$("all").onclick = function (e) { if (e.target == this) closeSheets(); };

/* ---------- shortlist drawer ---------- */
function renderSL() {
  var L2 = slItems();
  $("slsum").innerHTML = L2.length ? '<b style="color:#fff">' + plural(L2.length, unitWord(L2)) + '</b> · <b style="color:#fff">' + faces(L2) + "</b> faces" + '<span class="pr"><br>Total <b style="color:#fff">' + E(totalTxt(L2)) + "</b> · excl. VAT</span>" : "Nothing shortlisted yet.";
  $("sllist").innerHTML = L2.length ? L2.map(function (s) { return '<div class="it"><img src="' + imgT(s.photos[0]) + '" alt=""><button class="t" data-code="' + E(s.code) + '"><b>' + E(s.name) + "</b><small>" + E(s.code + " · " + s.area + " · " + sizeHead(s)) + '</small><em class="pr">' + E(priceTxt(s)) + '</em></button><button class="x" data-x="' + E(s.code) + '" aria-label="Remove" title="Remove">✕</button></div>'; }).join("")
    : '<div class="empty">Press <b>☆ Add to shortlist</b> on any location (or the <b>S</b> key) to collect the ones your client likes. Then download them all as one PDF.</div>';
  $("slpdf").disabled = !L2.length; $("slpdf").style.opacity = L2.length ? 1 : .45;
}
function openSL() { renderSL(); openSheet("sl", "#slx"); }
/* re-draw the visible slide after the shortlist changed, without restarting photos or maps */
function refresh() { var x = slides[cur]; if (x.t == "screen") { var b = $("panel").querySelector("[data-star]"); if (b) b.outerHTML = starBtn(S[x.i].code); } else if (x.t == "area") { var y = $("scene").querySelector(".ag"), t = y ? y.scrollTop : 0; go(cur); y = $("scene").querySelector(".ag"); if (y) y.scrollTop = t; } else if (x.t == "end") go(cur); }
$("slb").onclick = openSL; $("slx").onclick = closeSheets;
$("sl").onclick = function (e) { if (e.target == this) closeSheets(); };
$("sllist").onclick = function (e) { var x = e.target.closest("[data-x]"), t = e.target.closest("[data-code]"); if (x) { toggleSL(x.dataset.x); renderSL(); refresh(); } else if (t) { closeSheets(); var k = slideOf(t.dataset.code); if (k < 0) { TYPE = "all"; rebuild(); renderTabs(); renderTypes(); k = slideOf(t.dataset.code); } go(k); } };
$("slclr").onclick = function () { if (!SL.length) return; if (!confirm("Remove all " + SL.length + " from the shortlist?")) return; SL = []; saveSL(); renderSL(); refresh(); };
$("slpdf").onclick = exportPDF;
$("slcp").onclick = function () {
  var L2 = slItems(); if (!L2.length) { toast("Shortlist is empty"); return; }
  var txt = "Solutions Factory – Shortlist (" + plural(L2.length, unitWord(L2)) + ", " + faces(L2) + " faces" + (PRICES && HASPRICE ? ", " + totalTxt(L2) + ", excl. VAT" : "") + ")\n\n" + L2.map(function (s, k) { return (k + 1) + ". " + s.code + " – " + s.area + " – " + s.name + (s.faces != null ? " · " + plural(s.faces, "face") : "") + " · " + s.sizes.join(" / ") + (PRICES && HASPRICE ? " · " + priceTxt(s) + (s.price != null ? "/month" : "") : "") + (gurl(s) ? "\n   " + gurl(s) : ""); }).join("\n");
  function ok() { toast("Shortlist copied"); }
  function fb() { var ta = document.createElement("textarea"); ta.value = txt; document.body.appendChild(ta); ta.select(); try { document.execCommand("copy"); ok(); } catch (e) { toast("Copy not allowed here"); } ta.remove(); }
  if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(ok, fb); else fb();
};

/* ---------- shortlist PDF (jsPDF loaded on demand) ---------- */
function exportPDF() {
  var L2 = slItems(); if (!L2.length) { toast("Add locations to the shortlist first"); return; }
  var busy = document.createElement("div"); busy.id = "busy"; busy.textContent = "Preparing PDF…"; document.body.appendChild(busy);
  pdfLib().then(function () { return window.buildShortlistPDF(L2, { logo: ASSET.logo, bg: ASSET.bg, pdfbg: ASSET.pdfbg, img: ASSET.img, gurl: gurl, faces: faces, plural: plural, unitWord: unitWord, dimOf: dimOf, prices: PRICES && HASPRICE, priceTxt: priceTxt, totalTxt: totalTxt }); })
    .then(function () { toast("PDF downloaded"); }, function (e) { console.error(e); toast("Could not create the PDF – check your connection"); })
    .then(function () { busy.remove(); });
}

/* ---------- keys + swipe ---------- */
addEventListener("keydown", function (e) {
  var k = e.key;
  if ($("lb")) { if (k == "Escape" || k == "z" || k == "Z") closeLB(); else if (k == "ArrowRight") lbStep(1); else if (k == "ArrowLeft") lbStep(-1); else return; e.preventDefault(); return; }
  if (!$("all").hidden || !$("sl").hidden || !$("help").hidden) { if (k == "Escape") closeSheets(); return; }
  if (/INPUT|TEXTAREA|SELECT/.test(e.target.tagName) || e.ctrlKey || e.metaKey || e.altKey) return;
  if ((k == " " || k == "Enter") && e.target.closest && e.target.closest("button,a,[role=button]")) return; /* let the focused control act */
  if (e.target.closest && e.target.closest(".maplibregl-map") && /^Arrow|^[+=-]$/.test(k)) return;   /* arrows pan a focused map */
  if (k == "ArrowRight" || k == "PageDown" || k == " ") { e.preventDefault(); go(cur + 1); } else if (k == "ArrowLeft" || k == "PageUp") { e.preventDefault(); go(cur - 1); }
  else if (k == "Home") go(0); else if (k == "End") go(slides.length - 1); else if (k == "f" || k == "F") full(); else if (k == "a" || k == "A") openAll(); else if (k == "?") openSheet("help"); else if ((k == "p" || k == "P") && HASPRICE) togglePrices();
  else if ((k == "s" || k == "S") && slides[cur].t == "screen") { toggleSL(S[slides[cur].i].code); refresh(); }
  else if ((k == "z" || k == "Z") && slides[cur].t == "screen") lightbox();
}, true);
var tx = null, ty = 0;
document.addEventListener("touchstart", function (e) { tx = e.touches.length == 1 && !e.target.closest(".thumbs,.ag,.legend,#mapwrap,.sheet,#top,.gmap,#lb") ? e.touches[0].clientX : null; ty = e.touches[0].clientY; }, { passive: true });
document.addEventListener("touchend", function (e) { if (tx === null) return; var dx = e.changedTouches[0].clientX - tx, dy = e.changedTouches[0].clientY - ty; tx = null; if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) go(cur + (dx < 0 ? 1 : -1)); }, { passive: true });

/* the top bar height changes on phones (it wraps) – the layout below it follows */
function measure() { document.documentElement.style.setProperty("--top", $("top").offsetHeight + "px"); }
if (window.ResizeObserver) new ResizeObserver(measure).observe($("top")); addEventListener("resize", measure);
rebuild(); renderTabs(); renderTypes(); saveSL(); measure(); go(slideFromHash());
addEventListener("hashchange", function () { var k = slideFromHash(); if (k != cur) go(k); });
window.__map = function () { return MAP; }; window.__go = go; window.__slides = function () { return slides; }; window.__SL = function (a) { SL = a; saveSL(); }; window.__pdf = exportPDF;
})();
