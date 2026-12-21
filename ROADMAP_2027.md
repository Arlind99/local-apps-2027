# 2027 Local-First Apps Roadmap

Build **1 free, offline-first, local-storage, bilingual (EN/SQ) PWA per week** throughout 2027.

- **Cadence:** 2 Low + 1 Medium + 1 High per month = **52 apps** (20 Low, 20 Medium, 12 High).
- **Privacy Model:** All data stays on the user's device (IndexedDB / localStorage) with zero required backend or accounts.
- **Launch Strategy:** Start publishing publicly in **Week 4** on **LinkedIn, Reddit, and X** — share shipped apps consistently and invite user requests to shape upcoming weeks.

---

## Starter Kit Workflow

1. Scaffold a new app from `apps/_template`:
   ```bash
   pnpm new-app <slug> "<Display Name>"
   pnpm --filter <slug> dev
   ```
2. Shared monorepo packages included automatically:
   - **`@local-apps/storage`**: Dexie backup helpers (`exportDatabase`, `importDatabase`, `BackupSchema`) for atomic JSON Export/Import.
   - **`@local-apps/ui`**: Bilingual `EN` / `SQ` context (`local-apps-lang`), `ThemeToggle` (`local-apps-theme`), `DataBackupBar`, centralized `DonateButton` modal, and mobile-first `AppLayout`.
3. Build & check before publishing:
   ```bash
   pnpm --filter <slug> build
   pnpm --filter <slug> lint
   ```

---

## Low Tier (`3–5 hrs` each — 20 Apps)

| Done | # | App Name (Suggested Slug) | Replaces (Paid App) | Description | Key Tech / Notes |
| :---: | :---: | :--- | :--- | :--- | :--- |
| [x] | 1 | Subscription Tracker (`sub-tracker`) | Bobby, Rocket Money | Track monthly/yearly subscriptions, calculate total monthly/yearly cost, and show the next upcoming payment. | Dexie CRUD + summary cards |
| [x] | 2 | Bill Splitter (`bill-splitter`) | Splitwise | Track group trip/shared expenses and automatically calculate who owes whom. | Expense math algorithm |
| [x] | 3 | Quick Invoice (`quick-invoice`) | Invoice Simple, FreshBooks | Store company details locally, add line items/VAT, and generate print-ready PDF invoices. | Print CSS / PDF export |
| [x] | 4 | Debt Snowball (`debt-snowball`) | Undebt.it | Enter loans/installments with interest rates and view a month-by-month payoff schedule. | Financial calculation |
| [x] | 5 | Smart Grocery List (`grocery-list`) | AnyList, Bring! | Mobile-friendly shopping list that remembers frequent item prices and shows estimated total before checkout. | Dexie CRUD + mobile UX |
| [ ] | 6 | Habit Tracker (`habit-tracker`) | Streaks, Habitify | Visual heatmap grid (GitHub-style) to check off daily habits and track streaks. | Heatmap grid UI |
| [ ] | 7 | Focus Timer (`focus-timer`) | Forest, Session | 25/5 Pomodoro timer paired with daily tasks and a simple weekly focus-hours chart. | Timer + simple stats |
| [ ] | 8 | Time Tracker (`time-tracker`) | Toggl Track | Start/Stop timer per project, hourly rate calculation, and CSV export. | Timestamps + CSV export |
| [ ] | 9 | 5-Minute Journal (`daily-journal`) | Day One | 3 short daily reflection prompts, calendar navigation for past entries, and instant local search. | Dexie + search |
| [ ] | 10 | Read-It-Later (`read-later`) | Raindrop Pro, Pocket | Save links/articles with categories/tags and mark them as Unread or Read. | Tag filtering |
| [ ] | 11 | Hydration Log (`hydration-log`) | Waterllama, WaterMinder | Big mobile tap buttons (+250ml water, +1 coffee), daily goal progress, and 7-day history. | Mobile-first quick log |
| [ ] | 12 | Simple Workout Log (`workout-log`) | Strong, Hevy Pro | Log exercises, sets, and reps; automatically show previous session stats next time. | Relational Dexie tables |
| [ ] | 13 | Fasting Timer (`fasting-timer`) | Zero, Simple | 16:8 or 18:6 intermittent fasting timer with remaining time and completed session history. | Timer + history |
| [ ] | 14 | Recipe Box (`recipe-box`) | Paprika | Save personal recipes with ingredients and an auto-scaling multiplier (e.g., 2 to 4 servings). | Dynamic scaling math |
| [ ] | 15 | Maintenance Log (`maintenance-log`) | Simply Auto, HomeZada | Log service dates and details for cars, home appliances, or registrations, showing days since or next due date. | Date tracking |
| [ ] | 16 | Flashcards (`flashcards`) | Quizlet Plus, Anki iOS | Create Q&A decks for languages or exams and flip cards by tapping on mobile. | Card flip UI |
| [ ] | 17 | Packing List (`packing-list`) | PackPoint | Reusable trip templates (summer, winter, work) with a one-click Reset button for the next trip. | Templates + checklists |
| [ ] | 18 | Countdown & Days Since (`countdown`) | Countdown Star | Track days until an upcoming event or days since the last time something happened. | Date diff calculator |
| [ ] | 19 | QR Studio (`qr-studio`) | QR Code Monkey Pro | Generate offline QR codes for Wi-Fi, links, or contacts that never expire; save history and export PNG/SVG. | QR library + Blob export |
| [ ] | 20 | Watchlist / Reading Log (`media-log`) | Letterboxd Pro | Clean To-Watch/Watched & Reading list with star ratings and short personal notes. | Filters + ratings |

---

## Medium Tier (`8–12 hrs` each — 20 Apps)

| Done | # | App Name (Suggested Slug) | Replaces (Paid App) | Description | Key Tech / Notes |
| :---: | :---: | :--- | :--- | :--- | :--- |
| [ ] | 1 | Zero-Based Budget (`zero-budget`) | YNAB, Monarch Money | Manage multiple accounts (cash, bank), transactions, monthly category limits, CSV bank statement import, and charts. | Charts + CSV import |
| [ ] | 2 | Net Worth Tracker (`net-worth`) | Kubera | Track assets (savings, property, investments) and liabilities month over month with growth charts. | Time-series charts |
| [ ] | 3 | Personal CRM (`personal-crm`) | Pipedrive, HubSpot Starter | Track clients, deal pipeline (Lead → Negotiation → Active → Done), meeting notes, and follow-up reminders. | Pipeline + reminders |
| [ ] | 4 | Warranty Vault (`warranty-vault`) | Under My Roof, Sortly | Snap receipt photos on mobile (stored as Blobs in IndexedDB), set warranty expiration dates, and filter by item. | IndexedDB Blobs + camera |
| [ ] | 5 | Local Kanban (`local-kanban`) | Trello, Linear (basic) | Multiple boards, custom columns, drag-and-drop cards (`dnd-kit`), tags, checklists, and due dates. | `dnd-kit` |
| [ ] | 6 | Mini Second Brain (`second-brain`) | Obsidian (web), Bear | Markdown editor with live preview, folders/tags, `[[wiki-links]]` between notes, and full-text search. | Markdown + link parser |
| [ ] | 7 | ATS Resume Builder (`resume-builder`) | Novoresume, Zety, Enhancv | Form with reorderable sections, 2–3 clean ATS-friendly templates, live preview, and direct PDF export. | Live preview + PDF |
| [ ] | 8 | Time Blocking Planner (`time-blocking`) | Sunsama, Akiflow | Hourly day/week view where tasks can be dragged directly onto open calendar blocks. | Drag-to-calendar UI |
| [ ] | 9 | Local Vault (`local-vault`) | 1Password, Dashlane | Client-side password manager encrypted with Web Crypto API (AES-GCM) using a Master Password, plus password generator. | Web Crypto API |
| [ ] | 10 | Local PDF Toolkit (`pdf-toolkit`) | Adobe Acrobat, iLovePDF Pro, Smallpdf | Merge, split/delete pages, rotate, and add signatures/watermarks to PDFs purely in the browser. | `pdf-lib` |
| [ ] | 11 | Mockup Studio (`mockup-studio`) | Shots.so Pro, Xnapper | Upload a screenshot, add gradient backgrounds, browser/phone frames, shadows, text/arrows on Canvas, and export high-res. | HTML5 Canvas |
| [ ] | 12 | Bulk Image Optimizer (`image-optimizer`) | TinyPNG Pro | Drop 30–50 images at once, convert to WebP/JPG, resize/compress, and download all as a single `.zip`. | Canvas + `JSZip` |
| [ ] | 13 | Audio Trimmer (`audio-trimmer`) | AudioTrimmer Pro | Record voice or upload MP3/WAV, visualize waveform, trim unwanted parts, and save locally. | Web Audio API |
| [ ] | 14 | Mini Whiteboard (`mini-whiteboard`) | Miro, Whimsical | Zoom/pan canvas for boxes, connecting arrows, and sticky notes to sketch ideas/architectures; export PNG/SVG. | Canvas / SVG |
| [ ] | 15 | Meal & Macro Planner (`meal-planner`) | MyFitnessPal Pro, Cronometer | Local food database, weekly meal plan, calorie/macro calculation, and auto-generated grocery list. | Multi-table Dexie |
| [ ] | 16 | Trip Itinerary (`trip-itinerary`) | Wanderlog, TripIt Pro | Day-by-day schedule (flights, hotels, locations), trip budget tracker, and offline ticket/PDF/photo storage. | Blobs + timeline UI |
| [ ] | 17 | SRS Flashcards (`srs-flashcards`) | Anki iOS, RemNote | Spaced-repetition flashcards using the SM-2 algorithm, progress stats, and CSV deck import. | SM-2 algorithm |
| [ ] | 18 | Job Tracker (`job-tracker`) | Huntr, Teal | Track job applications (company, salary, status, interviews, notes), store sent CV versions, and show conversion stats. | Pipeline + stats |
| [ ] | 19 | Home Inventory (`home-inventory`) | Sortly | Organize items by room/box with photos and value; generate printable QR labels that show box contents when scanned. | QR + Blobs |
| [ ] | 20 | Instant Chart Maker (`chart-maker`) | Flourish, Datawrapper | Upload CSV, map columns, customize Bar/Line/Pie/Area chart colors, and export clean PNGs. | Charting lib + CSV |

---

## High Tier (`15–20 hrs` each — 12 Apps)

| Done | # | App Name (Suggested Slug) | Replaces (Paid App) | Description | Key Tech / Notes |
| :---: | :---: | :--- | :--- | :--- | :--- |
| [ ] | 1 | Mini CapCut (`mini-capcut`) | CapCut Pro, Veed.io | Browser video editor with timeline: trim/merge clips, resize (16:9 to 9:16), swap audio, add captions, export MP4 locally. | `FFmpeg.wasm` |
| [ ] | 2 | Mini Canva (`mini-canva`) | Canva Pro | Layered graphic editor with filters, custom fonts, social media templates, and high-res PNG/JPG export. | `Konva.js` / `Fabric.js` |
| [ ] | 3 | Local Loom (`local-loom`) | Loom Pro, Screen Studio | Record screen + PiP webcam bubble, basic zoom, and start/end trim before saving video locally. | `MediaRecorder API` |
| [ ] | 4 | Local Data Studio (`data-studio`) | Tableau, Excel Power Query | Open large CSV/JSON/Parquet files, run fast SQL queries in-browser, build pivot tables, and export results. | `DuckDB-WASM` |
| [ ] | 5 | Local Postman (`local-postman`) | Postman, Insomnia | REST API client with collections, env variables, auth headers, IndexedDB history, and `cURL`/`fetch` export. | `fetch` + collections |
| [ ] | 6 | ERD Designer (`erd-designer`) | dbdiagram.io Pro, Lucidchart | Visual/text database schema builder (`1:N`, `N:M`) with auto-layout and `CREATE TABLE` SQL + SVG/PNG export. | Graph layout + SQL gen |
| [ ] | 7 | Local Gantt (`local-gantt`) | TeamGantt, MS Project, Monday.com | Tasks/subtasks, dependencies (auto-shifting downstream tasks), drag-to-resize bars, and PDF export. | Gantt engine |
| [ ] | 8 | Mini QuickBooks (`mini-quickbooks`) | QuickBooks, Wave Pro | Combined invoicing, expenses with receipt photos, client list, VAT calculation, and monthly/yearly P&L reports. | Accounting + Blobs |
| [ ] | 9 | Local Slides (`local-slides`) | Pitch, Beautiful.ai | Drag-and-drop slide builder, clean themes, fullscreen presenter mode with speaker notes, and PDF export. | Canvas/DOM + print PDF |
| [ ] | 10 | Field Survey (`field-survey`) | Typeform, Jotform | Conditional-logic form builder for offline mobile data collection, instant charts, and Excel/CSV export. | Logic engine + charts |
| [ ] | 11 | Local Strava (`local-strava`) | Strava Summit, Komoot Premium | Import `.gpx` files, render routes on map, compute elevation, per-km pace, monthly progress charts, and local history. | `MapLibre` / `Leaflet` |
| [ ] | 12 | Local AirDrop (`local-airdrop`) | WeTransfer Pro, Wormhole | Server-less P2P file transfer between phone and PC via QR/short link (great for moving JSON backups between devices). | `WebRTC` |

---

## Notes & User Requests

Jot down ideas, feedback, and feature requests collected from LinkedIn, Reddit, and X starting in **Week 4**.

- **[Week # / Platform]:** _Idea or request..._
