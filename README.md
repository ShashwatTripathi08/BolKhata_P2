# BolKhata — Voice-First Shop Ledger

Voice-first credit ledger, stock tracker, supplier payables, receipts, UPI QR billing, and WhatsApp reminders for busy neighborhood shops — built with a 1-to-1 architectural editorial landing experience inspired by `loopsii.com` and a zero-backend local merchant console.

## Run Locally

### With Docker
```bash
docker compose up --build
# Open http://localhost:3000
```

### Without Docker
```bash
python3 -m http.server 3000
# Open http://localhost:3000
```

### Run Tests
```bash
node tests/parser.test.js
```

## Architecture
```text
index.html         14-band home landing + full merchant console (hash routed)
styles.css         Loopsii-inspired pastel/acid architectural system + dark & sunlight contrast modes
loopsii-motion.js  Zero-dep vanilla JS motion & canvas library (mosaic, scroll-scrub, confetti clock, pixel dissolve)
data-demo.js       Clean emptySeed(), optional v5 seed(), CSV_TEMPLATES, parseCsvImport(), trilingual SOP_SECTIONS
parser.js          English, Hinglish & Devanagari NLP parser + fuzzy matcher
voice.js           Synchronous local SpeechRecognition + BYOK Sarvam/Gemini + voiceprint & PIN
reports.js         Pure-JS ISO/IEC 18004 UPI QR, WA reminders, overdue aging, daily closing summary, CSV, PDFs & 8-page manual
app.js             V5 migration, router, console safeguards, itemized billing, roles, trash, audit log & Spotlight tour
assets/            3-capsule acid-lime logo.svg & favicon.svg
tests/             parser.test.js
```

## What's New in V5 (100% Frontend, Zero Backend Required)
- **Simple Iconic Logo**: Clean 3-capsule voice-wave/ledger mark on rounded `#c4f041` acid lime (`assets/logo.svg`, `assets/favicon.svg`, and printable PDFs).
- **Safe `bolkhata_v3` Schema Migration**: Upgrades existing browser data seamlessly with `suppliers`, `trash`, `voiceLog`, `staff`, `meta`, and customer reminder fields.
- **Goal-Based First-Time Welcome & Progressive Tips**: Fresh counter visitors pick what to start with (`Credit`, `Stock`, `Suppliers`, or `Reminders`), followed by a dismissible single-feature tip strip.
- **Suppliers (`To Pay`) Panel + Daily Closing Summary**: Track wholesale bills and payments alongside customer receivables, view Shop Net Position (`To Collect − To Pay`), and tap **`Close Day`** for Cash vs UPI split, low-stock reorder list, and copyable WhatsApp summary.
- **Scheduled Reminders & Overdue Aging**: `7d+` / `15d+` / `30d+` aging pills, filter chips (`All` | `Overdue` | `Advance` | `Settled`), `Weekly` / `15d` / `Monthly` / custom date schedules, and a **`Reminders Due`** queue.
- **Itemized Multi-Line Credit Bills + Optional GST**: Switch `+ Add Credit` between `Quick Amount` and `Itemized Bill` (pick stock items or custom lines, live subtotal, optional `0/5/12/18%` GST, auto stock deduction).
- **Bulk CSV Import, Contact Picker, Voice Audit Log & 30-Day Trash**: Download templates, preview/import `.csv` files safely, use Android Chrome Contact Picker (`navigator.contacts.select`), search voice history (`Saved`/`Undone`/`Blocked`/`Rejected`), and restore soft-deleted records within 30 days.
- **Staff Roles & Device Unlock**: `Owner`, `Cashier`, and `Helper` (with credit limit) profiles using salted pure-JS SHA-256 PINs, plus optional local WebAuthn Fingerprint/Face unlock with Owner PIN fallback.
- **Everyday Polish**: Weekly backup nudge, **High-Contrast Sunlight Mode**, **Save to Home Screen** guide (Android Chrome & iPhone Safari, no service worker), and footer **Privacy Policy**, **Terms & Conditions**, and **Cookie / Storage Settings** modals.

> **Honest Scope:** BolKhata runs completely in the browser using `localStorage` — no backend server, cloud database, or service worker required. Roles, Owner Voice Lock, and local WebAuthn unlock are counter-deterrence helpers on the device, not server-verified authentication. Remember to export regular JSON backups from Settings.

Built for **Scaler × Wispr Flow Hackathon 2026** by **Shashwat Tripathi** (B.Tech CSE AI & ML, TCET Mumbai).
