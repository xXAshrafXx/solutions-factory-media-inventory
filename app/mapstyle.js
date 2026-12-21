/* Solutions Factory – map style (warm dark, brand orange highways).
   Vector tiles: OpenFreeMap (OpenMapTiles schema). Rendered by MapLibre GL.
   tj     = the tile index (TileJSON) when it was fetched early, so the map skips that round trip
   glyphs = where the label fonts are (this site when served over http, else the map server) */
window.SF_MAP_STYLE = function (tj, glyphs) {
  "use strict";
  var NAME = ["coalesce", ["get", "name:en"], ["get", "name_en"], ["get", "name:latin"], ["get", "name"]];
  var REG = ["Noto Sans Regular"], BOLD = ["Noto Sans Bold"];
  var SRC = "omt", ATTR = '<a href="https://openfreemap.org" target="_blank" rel="noopener">OpenFreeMap</a> © <a href="https://www.openmaptiles.org/" target="_blank" rel="noopener">OpenMapTiles</a> © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>';
  function w(pairs) { return ["interpolate", ["exponential", 1.45], ["zoom"]].concat(pairs); }
  function road(id, classes, minz, color, width, extra) {
    var l = { id: id, type: "line", source: SRC, "source-layer": "transportation", minzoom: minz,
      filter: ["all", ["match", ["get", "class"], classes, true, false], ["!=", ["get", "brunnel"], "tunnel"]],
      layout: { "line-cap": "round", "line-join": "round" }, paint: { "line-color": color, "line-width": width } };
    if (extra) for (var k in extra) l.paint[k] = extra[k];
    return l;
  }
  var omt = { type: "vector", attribution: ATTR };
  if (tj && tj.tiles && tj.tiles.length) { omt.tiles = tj.tiles; omt.minzoom = tj.minzoom || 0; omt.maxzoom = tj.maxzoom || 14; }
  else omt.url = "https://tiles.openfreemap.org/planet";
  var major = ["motorway", "trunk"], primary = ["primary"], secondary = ["secondary", "tertiary"], minor = ["minor", "service"];
  return {
    version: 8,
    glyphs: glyphs || "https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf",
    sources: { omt: omt },
    layers: [
      { id: "bg", type: "background", paint: { "background-color": "#1b1512" } },
      { id: "landcover", type: "fill", source: SRC, "source-layer": "landcover", paint: { "fill-color": ["match", ["get", "class"], "sand", "#221b15", "wood", "#1a1f16", "grass", "#1c2017", "farmland", "#1d1f17", "#1d1a15"], "fill-opacity": .9 } },
      { id: "landuse", type: "fill", source: SRC, "source-layer": "landuse", minzoom: 9, paint: { "fill-color": ["match", ["get", "class"], "residential", "#211a16", "commercial", "#251b16", "industrial", "#221c1a", "cemetery", "#1e2019", "#211b17"], "fill-opacity": ["interpolate", ["linear"], ["zoom"], 9, 0, 11, 1] } },
      { id: "park", type: "fill", source: SRC, "source-layer": "park", paint: { "fill-color": "#1f2a1c", "fill-opacity": .7 } },
      { id: "water", type: "fill", source: SRC, "source-layer": "water", paint: { "fill-color": "#13202a" } },
      { id: "waterway", type: "line", source: SRC, "source-layer": "waterway", paint: { "line-color": "#13202a", "line-width": w([8, .6, 16, 6]) } },
      { id: "aeroway", type: "fill", source: SRC, "source-layer": "aeroway", minzoom: 11, filter: ["==", ["geometry-type"], "Polygon"], paint: { "fill-color": "#252022" } },
      { id: "building", type: "fill", source: SRC, "source-layer": "building", minzoom: 14, paint: { "fill-color": "#2a221e", "fill-outline-color": "#332924", "fill-opacity": ["interpolate", ["linear"], ["zoom"], 14, 0, 15, 1] } },
      { id: "boundary", type: "line", source: SRC, "source-layer": "boundary", filter: ["<=", ["get", "admin_level"], 4], paint: { "line-color": "#4a3a31", "line-width": 1, "line-dasharray": [3, 2] } },
      road("road-minor", minor, 12, "#2f2621", w([12, .5, 14, 2, 18, 14])),
      road("rail", ["rail", "transit"], 11, "#3d332d", w([11, .6, 18, 2]), { "line-dasharray": [2, 2] }),
      road("road-secondary-case", secondary, 10, "#1b1512", w([10, 1.2, 14, 5, 18, 26])),
      road("road-secondary", secondary, 9, "#45362c", w([9, .5, 14, 3.5, 18, 22])),
      road("road-primary-case", primary, 8, "#1b1512", w([8, 1.4, 14, 6.5, 18, 30])),
      road("road-primary", primary, 7, "#5a3f2b", w([7, .5, 14, 5, 18, 26])),
      road("road-major-case", major, 6, "#1b1512", w([6, 1.4, 14, 8, 18, 34])),
      road("road-major", major, 5, "#8a4a22", w([5, .6, 10, 1.8, 14, 6, 18, 30])),
      { id: "water-name", type: "symbol", source: SRC, "source-layer": "water_name", filter: ["==", ["geometry-type"], "Point"], layout: { "text-field": NAME, "text-font": REG, "text-size": 12 }, paint: { "text-color": "#5f7a8c", "text-halo-color": "#13202a", "text-halo-width": 1.2 } },
      { id: "road-name", type: "symbol", source: SRC, "source-layer": "transportation_name", minzoom: 12.5,
        filter: ["match", ["get", "class"], ["motorway", "trunk", "primary", "secondary", "tertiary", "minor"], true, false],
        layout: { "symbol-placement": "line", "text-field": NAME, "text-font": REG, "text-size": ["interpolate", ["linear"], ["zoom"], 13, 10, 17, 13], "text-max-angle": 30, "symbol-spacing": 350, "text-padding": 4 },
        paint: { "text-color": "#a8978c", "text-halo-color": "#1b1512", "text-halo-width": 1.6 } },
      { id: "place-minor", type: "symbol", source: SRC, "source-layer": "place", minzoom: 11,
        filter: ["match", ["get", "class"], ["suburb", "quarter", "neighbourhood", "village", "hamlet"], true, false],
        layout: { "text-field": NAME, "text-font": REG, "text-size": ["interpolate", ["linear"], ["zoom"], 11, 10.5, 15, 13], "text-transform": "uppercase", "text-letter-spacing": .08, "text-max-width": 8, "text-padding": 6 },
        paint: { "text-color": "#9d8b80", "text-halo-color": "#1b1512", "text-halo-width": 1.4 } },
      { id: "place-town", type: "symbol", source: SRC, "source-layer": "place", minzoom: 8,
        filter: ["==", ["get", "class"], "town"],
        layout: { "text-field": NAME, "text-font": REG, "text-size": ["interpolate", ["linear"], ["zoom"], 8, 11, 13, 15], "text-max-width": 8, "text-padding": 6 },
        paint: { "text-color": "#d6c6ba", "text-halo-color": "#1b1512", "text-halo-width": 1.5 } },
      { id: "place-city", type: "symbol", source: SRC, "source-layer": "place",
        filter: ["==", ["get", "class"], "city"],
        layout: { "text-field": NAME, "text-font": BOLD, "text-size": ["interpolate", ["linear"], ["zoom"], 5, 12, 12, 19], "text-max-width": 8, "text-padding": 8 },
        paint: { "text-color": "#f1e4da", "text-halo-color": "#1b1512", "text-halo-width": 1.8 } }
    ]
  };
};
