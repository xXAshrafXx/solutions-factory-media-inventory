# Solutions Factory website

The website is built from one Excel file. Edit the Excel, run **Build**, upload `dist.zip` to Vercel.

## Folder
| Path | What it is |
|---|---|
| `Solutions-Factory-Inventory.xlsx` | **The only file you normally edit** – one row per location |
| `photos/` | Original photos, named in the Excel "Photos" column |
| `build.py` | Turns the Excel + photos into the website (`dist/` and `dist.zip`) |
| `app/` | Website code: `app.js` (slides, shortlist), `app.css` (design), `pdf.js` (shortlist PDF), `_body.html` (page markup) |
| `vendor/` | Map library, PDF library, fonts, logo, backgrounds |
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

## Changing the design or code
- Colours, sizes, fonts: `app/app.css` (brand orange is `--o`).
- Slide text and behaviour: `app/app.js`.
- PDF layout: `app/pdf.js`.
Run the build again after any change – the site in `dist/` is generated, never edit it directly.

## Why it is fast
- First load is only the page, CSS, app script, fonts and one background (~400 KB).
- Photos become WebP in two sizes (480 px thumbnails, 1280 px main), load per slide, and the next photo is preloaded.
- The map library loads in the background after the cover; the PDF library loads only when someone downloads a PDF.
- Every file has a content hash in its name and browsers cache it for a year (`vercel.json`).
