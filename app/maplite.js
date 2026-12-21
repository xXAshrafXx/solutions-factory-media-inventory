/* Backup map for browsers without WebGL 2 (old PCs, office PCs with graphics acceleration off,
   some older phones). Leaflet + the site's own canvas tile drawer: works on any browser.
   Loaded only when the main MapLibre map cannot start. Same pins, clicks and framing. */
window.SFLite = (function () {
  "use strict";
  var m = null, mk = {}, opt = null;
  function init(o) {
    opt = o;
    m = window.map = L.map("map", { zoomControl: false, zoomSnap: .25, preferCanvas: true, attributionControl: true, minZoom: 5, maxZoom: 18 }).setView([30.04, 31.24], 10);
    L.control.zoom({ position: "bottomright" }).addTo(m);
    window.addStreets();
    o.items.forEach(function (s) {
      if (s.lat == null || s.lon == null) return;
      var el = document.createElement("div"); el.className = "lpin" + (s.type == "Static" ? " st" : "");
      var mark = L.marker([s.lat, s.lon], { icon: L.divIcon({ className: "lmk", html: el, iconSize: [0, 0] }), riseOnHover: true, keyboard: false });
      mark.bindTooltip(o.tip(s), { className: "ltip", direction: "top", offset: [0, -12] });
      mark.on("click", function () { o.click(s.code); });
      mk[s.code] = { el: el, m: mark, s: s };
    });
    return m;
  }
  /* pts = pins of the current slide, ctx = dimmed context pins (other areas) */
  function show(pts, ctx, starred) {
    if (!m) return;
    var on = {}, dim = {};
    pts.forEach(function (s) { on[s.code] = 1; }); ctx.forEach(function (s) { dim[s.code] = 1; });
    Object.keys(mk).forEach(function (c) {
      var x = mk[c], vis = on[c] || dim[c];
      if (vis && !m.hasLayer(x.m)) x.m.addTo(m); else if (!vis && m.hasLayer(x.m)) m.removeLayer(x.m);
      x.el.classList.toggle("dim", !!dim[c] && !on[c]);
      x.el.classList.toggle("star", !!starred(c));
    });
  }
  function fit(list, maxZ, p, animate) {
    if (!m) return;
    var pts = list.filter(function (s) { return s.lat != null && s.lon != null; }).map(function (s) { return [s.lat, s.lon]; });
    if (!pts.length) return;
    m.invalidateSize();
    var o = { paddingTopLeft: [p.left, p.top], paddingBottomRight: [p.right, p.bottom], maxZoom: maxZ || 13 };
    if (pts.length == 1) pts.push(pts[0]);
    if (animate) m.flyToBounds(pts, Object.assign({ duration: .9 }, o)); else m.fitBounds(pts, o);
  }
  function hover(code, on) { var x = mk[code]; if (x) { x.el.classList.toggle("hl", !!on); if (on) x.m.openTooltip(); else x.m.closeTooltip(); } }
  return { init: init, show: show, fit: fit, hover: hover };
})();
