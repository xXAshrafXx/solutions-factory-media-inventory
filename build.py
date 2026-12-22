#!/usr/bin/env python3
"""Build the Solutions Factory website from the inventory Excel.

usage: python build.py            (uses Solutions-Factory-Inventory.xlsx, photos/, dist/ next to this file)
       python build.py <excel> <photos folder> <output folder>
Produces dist/ (static site for Vercel) and dist.zip. Prints a validation report.
Only rows with Status = Live are published. Internal columns are never copied.
"""
import sys, os, re, json, math, hashlib, shutil, subprocess, zipfile, urllib.request, urllib.error, urllib.parse
from openpyxl import load_workbook
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
def find_esbuild():
    if os.environ.get("ESBUILD"): return [os.environ["ESBUILD"]]
    for n in (("esbuild.cmd",) if os.name == "nt" else ("esbuild",)):
        p = os.path.join(HERE, "node_modules", ".bin", n)
        if os.path.exists(p): return [p]
    if shutil.which("esbuild"): return [shutil.which("esbuild")]
    return None   # no minifier: files are copied as they are (still works, slightly bigger)
ESBUILD = find_esbuild()
SIZES = {"t": 480, "m": 1280}

def h8(b): return hashlib.sha1(b).hexdigest()[:8]

# ---- exact pin positions from the Google Maps links ----
# A short link (maps.app.goo.gl/...) redirects to a full Google Maps address that contains the
# exact coordinates. They are looked up once and kept in link-coords.json, so later builds are
# fast and work offline. When a link gives coordinates, they win over the Excel coordinates.
LINKCACHE = os.path.join(HERE, "link-coords.json")
UA = {"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140 Safari/537.36"}
def coords_in(url):
    for pat in (r"!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)",                 # exact place pin
                r"/maps/search/(-?\d+\.\d+),\s*\+?(-?\d+\.\d+)",     # dropped pin
                r"[?&](?:q|query|ll)=(-?\d+\.\d+),\s*\+?(-?\d+\.\d+)",
                r"/maps/place/(-?\d+\.\d+),\s*\+?(-?\d+\.\d+)",
                r"@(-?\d+\.\d+),(-?\d+\.\d+)"):                    # map centre (least exact)
        m = re.search(pat, url.replace("%2C", ",").replace("%20", " "))
        if m: return [float(m.group(1)), float(m.group(2))]
    return None
class _NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *a): return None
def resolve_link(url):
    """Follow redirects by hand (max 5) until an address with coordinates appears."""
    opener = urllib.request.build_opener(_NoRedirect)
    for _ in range(5):
        c = coords_in(url)
        if c: return c
        try:
            r = opener.open(urllib.request.Request(url, headers=UA), timeout=15); body = r.read(200000).decode("utf-8", "ignore")
            return coords_in(body)                                           # no redirect: look in the page
        except urllib.error.HTTPError as e:
            if e.code in (301, 302, 303, 307, 308) and e.headers.get("Location"): url = urllib.parse.urljoin(url, e.headers["Location"]); continue
            raise
    return coords_in(url)
def link_coords(links):
    cache = json.load(open(LINKCACHE, encoding="utf-8")) if os.path.exists(LINKCACHE) else {}
    todo = [l for l in links if l and l not in cache]
    if todo: print(f"Looking up {len(todo)} new Google Maps link(s)...")
    changed, offline = False, 0
    for l in todo:
        try: cache[l] = resolve_link(l); changed = True
        except Exception as e: offline += 1                                     # no internet: try again next build
    if offline: print(f"  note: {offline} link(s) could not be looked up (no internet?) - Excel coordinates used for those")
    if changed: json.dump(dict(sorted(cache.items())), open(LINKCACHE, "w", encoding="utf-8"), indent=1)
    return cache
def km(a, b):
    la1, lo1, la2, lo2 = map(math.radians, (a[0], a[1], b[0], b[1]))
    return 6371 * 2 * math.asin(math.sqrt(math.sin((la2 - la1) / 2) ** 2 + math.cos(la1) * math.cos(la2) * math.sin((lo2 - lo1) / 2) ** 2))

def read_excel(path):
    wb = load_workbook(path, data_only=True)
    ws = wb["Inventory"]
    head = [str(c.value).strip() if c.value else "" for c in ws[1]]
    col = {h: i for i, h in enumerate(head)}
    need = ["Code", "Status", "Type", "Area", "Name", "Faces", "Faces Label", "Sizes (one per line)", "Ad Duration", "Material (static)", "Lighting (static)",
            "Google Maps Link", "Coordinates (lat, lon)", "Exact Location", "Photos (file names)", "Photo Labels"]
    miss = [n for n in need if n not in col]
    if miss: raise SystemExit("Missing columns in Inventory sheet: " + ", ".join(miss))
    rate_col = next((i for h, i in col.items() if h.lower().startswith("monthly rate")), None)   # optional price column
    rows = []
    for r in ws.iter_rows(min_row=2, values_only=True):
        if not any(v not in (None, "") for v in r): continue
        d = {n: r[col[n]] for n in need}
        d["_rate"] = r[rate_col] if rate_col is not None else None
        rows.append(d)
    areas = []
    for r in wb["Areas"].iter_rows(min_row=2, values_only=True):
        if r and r[0]: areas.append({"name": str(r[0]).strip(), "short": str(r[1]).strip() if len(r) > 1 and r[1] else str(r[0]).strip()})
    return rows, areas

def s(v): return "" if v is None else str(v).strip()

def build(xlsx, photos, out):
    rows, areas = read_excel(xlsx)
    names = [a["name"] for a in areas]
    errs, warns, items, codes = [], [], [], set()
    for n, r in enumerate(rows, 2):
        code = s(r["Code"]); st = s(r["Status"]).lower()
        if not code: errs.append(f"Row {n}: missing Code"); continue
        if code in codes: errs.append(f"Row {n}: duplicate code {code}")
        codes.add(code)
        if st not in ("live", "hidden"): errs.append(f"{code}: Status must be Live or Hidden"); continue
        if st != "live": continue
        typ = s(r["Type"]).capitalize() or "Digital"
        if typ not in ("Digital", "Static"): errs.append(f"{code}: Type must be Digital or Static")
        area = s(r["Area"])
        if area not in names: errs.append(f"{code}: area '{area}' is not on the Areas sheet")
        faces = r["Faces"]
        try: faces = int(faces) if faces not in (None, "") else None
        except Exception: errs.append(f"{code}: Faces must be a number"); faces = None
        lat = lon = None; c = s(r["Coordinates (lat, lon)"])
        if c:
            m = re.match(r"^\s*(-?\d+(?:\.\d+)?)\s*[, ]\s*(-?\d+(?:\.\d+)?)\s*$", c)
            if m and 20 < float(m.group(1)) < 35 and 24 < float(m.group(2)) < 37: lat, lon = float(m.group(1)), float(m.group(2))
            else: errs.append(f"{code}: Coordinates '{c}' not understood (use: 30.0123, 31.4567)")
        else: warns.append(f"{code}: no coordinates – no map pin")
        link = s(r["Google Maps Link"])
        if link and not link.startswith("https://"): errs.append(f"{code}: Google Maps link must start with https://")
        price = r.get("_rate")
        if price in (None, ""): price = None
        else:
            try: price = int(round(float(str(price).replace(",", "").replace("EGP", "").strip())))
            except Exception: errs.append(f"{code}: Monthly Rate must be a number (e.g. 250000)"); price = None
        ph = [p.strip() for p in s(r["Photos (file names)"]).split(";") if p.strip()]
        lab = [p.strip() for p in s(r["Photo Labels"]).split(";")]
        if not ph: errs.append(f"{code}: no photos")
        for p in ph:
            if not os.path.exists(os.path.join(photos, p)): errs.append(f"{code}: photo file '{p}' not found")
        items.append(dict(code=code, type=typ, area=area, name=s(r["Name"]), faces=faces, flab=s(r["Faces Label"]) or None,
                          sizes=[x.strip() for x in s(r["Sizes (one per line)"]).split("\n") if x.strip()], dur=s(r["Ad Duration"]) or None,
                          mat=s(r["Material (static)"]) or None, light=s(r["Lighting (static)"]) or None, link=link or None, lat=lat, lon=lon,
                          exact=s(r["Exact Location"]).lower() == "yes", price=price, photos=[{"src": p, "label": (lab[i] if i < len(lab) and lab[i] else None)} for i, p in enumerate(ph)]))
    if errs:
        print("ERRORS – nothing built:"); [print("  -", e) for e in errs]; raise SystemExit(1)
    # pins: take the exact position from the Google Maps link when there is one
    lc = link_coords(sorted({i["link"] for i in items if i["link"]})); moved = []
    for it in items:
        c = lc.get(it["link"]) if it["link"] else None
        if not c or not (20 < c[0] < 35 and 24 < c[1] < 37): continue
        if it["lat"] is not None:
            d = km((it["lat"], it["lon"]), c)
            if d > 0.15: moved.append((it["code"], d, c))
        it["lat"], it["lon"], it["exact"] = round(c[0], 6), round(c[1], 6), True
    if moved:
        print(f"Pins moved to the Google Maps link position ({len(moved)}) - consider updating the Excel coordinates:")
        for code, d, c in sorted(moved, key=lambda x: -x[1]): print(f"  {code}: {d:.1f} km off  ->  {c[0]:.6f}, {c[1]:.6f}")
    # keep Areas-sheet order, then sheet order inside each area
    items.sort(key=lambda x: names.index(x["area"]))

    shutil.rmtree(out, ignore_errors=True); os.makedirs(out + "/img"); os.makedirs(out + "/assets")
    cache = os.path.join(HERE, ".imgcache"); os.makedirs(cache, exist_ok=True)
    nimg = 0
    for it in items:
        for k, p in enumerate(it["photos"]):
            raw = open(os.path.join(photos, p["src"]), "rb").read(); hh = h8(raw)
            base = f"{it['code']}-{k+1}"
            for key, w in SIZES.items():
                fn = f"{base}-{w}.{hh}.webp"; cp = os.path.join(cache, fn)
                if not os.path.exists(cp):
                    im = Image.open(os.path.join(photos, p["src"])).convert("RGB")
                    if im.width > w: im = im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
                    im.save(cp, "WEBP", quality=72 if key == "m" else 66, method=5)
                shutil.copy(cp, f"{out}/img/{fn}"); p[key] = fn; nimg += 1
            del p["src"]

    def asset(name, data, ext):
        fn = f"{name}.{h8(data)}.{ext}"; open(f"{out}/assets/{fn}", "wb").write(data); return "assets/" + fn
    def mini(paths, loader):
        src = "\n;\n".join(open(p, encoding="utf-8").read() for p in paths)
        if not ESBUILD: return src.encode("utf-8")
        args = ESBUILD + (["--minify", "--loader=js", "--target=es2017"] if loader == "js" else ["--minify", "--loader=css"])
        try:
            r = subprocess.run(args, input=src.encode("utf-8"), capture_output=True, shell=os.name == "nt")
            if r.returncode == 0 and r.stdout: return r.stdout
            print("note: minifier failed, using unminified files:", r.stderr.decode(errors="ignore")[:200])
        except OSError as e:
            print("note: minifier could not start, using unminified files:", e)
        return src.encode("utf-8")
    V = os.path.join(HERE, "vendor"); A = os.path.join(HERE, "app")
    shutil.copytree(f"{V}/glyphs", f"{out}/glyphs")   # map label fonts, served from this site (fast) instead of the map server
    def webp(path, q):
        im = Image.open(path).convert("RGB"); import io; b = io.BytesIO(); im.save(b, "WEBP", quality=q, method=5); return b.getvalue()
    fm = asset("montserrat", open(f"{V}/Montserrat.woff2", "rb").read(), "woff2")
    fo = asset("opensans", open(f"{V}/OpenSans.woff2", "rb").read(), "woff2")
    bg = asset("bg", webp(f"{V}/bg_s.jpg", 70), "webp")
    pdfbg = asset("pdfbg", webp(f"{V}/pdfbg.jpg", 80), "webp")
    logo = asset("logo", open(f"{V}/logo_s.png", "rb").read(), "png")
    css = open(f"{A}/app.css", encoding="utf-8").read().replace("__FONT_M__", "../" + fm).replace("__FONT_O__", "../" + fo).replace("__BG__", "../" + bg)
    tmpc = f"{out}/_t.css"; open(tmpc, "w", encoding="utf-8").write(css); cssA = asset("app", mini([tmpc], "css"), "css"); os.remove(tmpc)
    appjs = asset("app", mini([f"{A}/app.js"], "js"), "js")
    # MapLibre GL is already minified: copied as it is, with the site's map style appended
    mapcss = asset("map", open(f"{V}/maplibre-gl.css", "rb").read(), "css")
    mapjs = asset("map", open(f"{V}/maplibre-gl.js", "rb").read() + b"\n;\n" + mini([f"{A}/mapstyle.js"], "js"), "js")
    # backup map for browsers without WebGL 2: Leaflet + canvas tile drawer (loaded only when needed)
    litecss = asset("maplite", mini([f"{V}/leaflet.css"], "css"), "css")
    litejs = asset("maplite", mini([f"{V}/leaflet-lite.js", f"{A}/maplite.js"], "js"), "js")
    pdfjs = asset("pdf", open(f"{V}/jspdf.js", "rb").read() + b"\n;\n" + mini([f"{A}/pdf.js"], "js"), "js")

    data = json.dumps({"areas": [a for a in areas if any(i["area"] == a["name"] for i in items)], "items": items}, ensure_ascii=False, separators=(",", ":")).replace("</", "<\\/")
    ASSET = {"img": "img/", "logo": logo, "bg": bg, "pdfbg": pdfbg, "mapcss": mapcss, "mapjs": mapjs, "litecss": litecss, "litejs": litejs, "pdfjs": pdfjs}
    body = open(f"{A}/_body.html", encoding="utf-8").read().replace("__LOGO__", logo)
    first = items[0]["photos"][0]["m"] if items else ""
    html = f"""<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8">
<title>Solutions Factory – Outdoor Media Inventory 2026</title>
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="description" content="Solutions Factory digital LED screens and billboards across Cairo, Giza and Alexandria – photos, sizes and Google Maps locations.">
<meta name="theme-color" content="#0d0908">
<meta property="og:title" content="Solutions Factory – Outdoor Media Inventory 2026">
<meta property="og:description" content="{len(items)} locations with photos, sizes and map locations.">
<meta property="og:image" content="{bg}">
<link rel="icon" href="{logo}">
<link rel="preload" href="{fm}" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="{bg}" as="image">
<link rel="preconnect" href="https://tiles.openfreemap.org" crossorigin>
<link rel="stylesheet" href="{cssA}">
</head>{body}<script>window.INV={data};window.ASSET={json.dumps(ASSET)};</script>
<script src="{appjs}" defer></script>
</body></html>"""
    open(f"{out}/index.html", "w", encoding="utf-8", newline="\n").write(html)
    json.dump({"headers": [
        {"source": "/assets/(.*)", "headers": [{"key": "Cache-Control", "value": "public, max-age=31536000, immutable"}]},
        {"source": "/img/(.*)", "headers": [{"key": "Cache-Control", "value": "public, max-age=31536000, immutable"}]},
        {"source": "/glyphs/(.*)", "headers": [{"key": "Cache-Control", "value": "public, max-age=2592000"}]},
        {"source": "/", "headers": [{"key": "Cache-Control", "value": "public, max-age=0, must-revalidate"}]}]}, open(f"{out}/vercel.json", "w"), indent=1)
    z = out.rstrip("/") + ".zip"
    if os.path.exists(z): os.remove(z)
    with zipfile.ZipFile(z, "w", zipfile.ZIP_DEFLATED) as zf:
        for root, _, files in os.walk(out):
            for f in files:
                p = os.path.join(root, f); zf.write(p, os.path.relpath(p, out))
    tot = sum(os.path.getsize(os.path.join(r, f)) for r, _, fs in os.walk(out) for f in fs)
    print(f"Built {len(items)} live locations ({sum(1 for i in items if i['type']=='Static')} static), {nimg} images, {tot/1e6:.1f} MB -> {z}")
    print(f"index.html {os.path.getsize(out+'/index.html')/1e3:.0f} KB")
    for w in warns: print("  note:", w)

if __name__ == "__main__":
    a = sys.argv[1:4] or [os.path.join(HERE, "Solutions-Factory-Inventory.xlsx"), os.path.join(HERE, "photos"), os.path.join(HERE, "dist")]
    if not ESBUILD: print("note: esbuild not found (run: npm install) – building without minifying")
    build(*a)
