# Solutions Factory website

The website is built from one Excel file. Edit the Excel, run **Build**, upload `dist.zip` to Vercel.

## Folder
| Path | What it is |
|---|---|
| `Solutions-Factory-Inventory.xlsx` | **The only file you normally edit** – one row per location |
| `photos/` | Original photos, named in the Excel "Photos" column |
| `build.py` | Turns the Excel + photos into the website (`dist/` and `dist.zip`) |
| `app/` | Website code: `app.js` (slides, map, shortlist), `app.css` (design), `mapstyle.js` (map colours and labels), `pdf.js` (shortlist PDF), `_body.html` (page markup) |
| `vendor/` | Map library (MapLibre GL), PDF library, fonts, logo, backgrounds |
| `link-coords.json` | Exact pin positions read from the Google Maps links (made by the build – keep it) |
| `.vscode/tasks.json` | One-click tasks for VS Code |

## First time in VS Code (Windows)
1. Install **Python 3** (python.org – tick "Add python.exe to PATH") and **Node.js LTS** (nodejs.org).
2. Unzip this folder and open it in VS Code: **File → Open Folder…**
3. **Terminal → Run Task… → 1. Setup (first time only)**

## Every time you change something
1. Edit `Solutions-Factory-Inventory.xlsx` (and put any new photos in `photos/`). Close the Excel file.
2. **Terminal → Run Build Task** (Ctrl+Shift+B). The terminal shows any mistakes in the Excel (missing photo, bad coordinates…); nothing is built until they are fixed.
3. **Terminal → Run Task… → 3. Preview website**, then open http://localhost:8080 in your browser. Stop it with Ctrl+C in the terminal.
4. Upload `dist.zip` at **vercel.com/drop** (same project name keeps the same link).

## Map pins
- A location's pin is placed where its **Google Maps Link** points. The build reads the exact position from the link (first time only, needs internet) and keeps it in `link-coords.json`.
- Locations without a link use the **Coordinates** column. The build lists any pin that was far from the Excel coordinates, so you can correct the Excel.
- Best result: give every location a Google Maps link (share → copy link from the Google Maps app).

## Changing the design or code
- Colours, sizes, fonts: `app/app.css` (brand orange is `--o`).
- Slide text and behaviour: `app/app.js`.
- Map colours, roads and labels: `app/mapstyle.js` (map data: OpenFreeMap, free, no key needed).
- PDF layout: `app/pdf.js`.
Run the build again after any change – the site in `dist/` is generated, never edit it directly.

## Why it is fast
- First load is only the page, CSS, app script, fonts and one background (~400 KB).
- Photos become WebP in two sizes (480 px thumbnails, 1280 px main), load per slide, and the next photo is preloaded.
- The map is built in the background while the cover is showing (already framed on the overview), so it is ready when the tour starts. Map label fonts are served from this site, and the map's tile index is requested as soon as the page opens. The map library (~300 KB compressed) is never part of the first load; the PDF library loads only when someone downloads a PDF.
- Every file has a content hash in its name and browsers cache it for a year (`vercel.json`).

## Links to a slide
The address bar follows the presentation, so you can send a link straight to one location (`…/#/D-012`), an area (`…/#/area/Maadi`) or the map (`…/#/map`).

## Map on every device
The main map (MapLibre) needs WebGL 2 on a real graphics card. Visitors automatically get a lighter backup map (`app/maplite.js` + `vendor/leaflet-lite.js`, same pins and clicks) when:
- the browser has no WebGL 2 (old browsers, graphics acceleration off, some older phones);
- WebGL only runs in software (no graphics driver, remote desktop, virtual machines) – the fast map would freeze the page there;
- the browser loses the graphics card while the map is open (driver reset, waking from sleep, too many tabs) and does not get it back within 3 seconds.

To see the backup map on your own PC, open the site with `?lite` at the end of the address (e.g. `http://localhost:8080/?lite#/map`).

## Prices
The **Monthly Rate EGP** column in the Excel is shown on the site (screen panel, tiles, shortlist total, PDF). Empty = "On request". Visitors can hide all prices with the **Prices** button (or the P key); a link ending in `?prices=off` opens with prices hidden.
