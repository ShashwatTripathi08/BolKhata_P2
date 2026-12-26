# BolKhata — Voice-First Shop Ledger

Voice-first credit ledger, stock tracker, receipts, UPI QR billing, and WhatsApp reminders for busy neighborhood shops — built with a crisp architectural editorial landing experience inspired by `loopsii.com` and a zero-backend local merchant console.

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
styles.css         Loopsii-inspired pastel/acid architectural design system + dark mode
loopsii-motion.js  Zero-dep vanilla JS motion & canvas library (mosaic, scroll-scrub, confetti clock, pixel dissolve)
data-demo.js       Clean emptySeed(), optional sample seed(), trilingual SOP_SECTIONS
parser.js          English, Hinglish & Devanagari NLP parser + fuzzy matcher
voice.js           Synchronous local SpeechRecognition + BYOK Sarvam/Gemini + voiceprint & PIN
reports.js         Pure-JS ISO/IEC 18004 UPI QR, WA reminders, analytics, CSV, statements & 8-page manual PDF
app.js             State store, router, console safeguards, OptionWheel, dual-area chart, Spotlight tour
assets/            logo.svg & favicon.svg
tests/             parser.test.js
```

## Key Features
- **3-Way Language Purity (`English` | `Hinglish` | `हिंदी`)** across the landing page, console, reminders, statements, and manual.
- **Clean Empty Start (`bolkhata_v3`)** with opt-in **Load Sample Shop**.
- **Voice-First Counter (`#counter`)**: inline-editable store name, 5-step Spotlight tutorial, watermarked summary tiles, collapsible Credit & Inventory panels, left-swipe WhatsApp/Delete, unified Payment & Share sheet (Record Payment → UPI QR → Tear-to-Settle Receipt → WhatsApp Reminder → Customer PDF), and synchronous `SpeechRecognition` voice capture.
- **Reports (`#reports`)**: curved always-visible period wheel, smooth dual-area trend chart, monotonic top bars, receipt preview, ledger table, CSV & A4 PDF statements.
- **Owner Manual (`#manual`)**: balanced 4×2 grid (`01`–`07` + `08 PDF Guide`) with an 8-page printable A4 PDF booklet.
- **Settings (`#settings`)**: BYOK Sarvam Saaras v4 / Gemini AI providers, 3-sample local Owner Voiceprint Lock + 4–6 digit PIN override, JSON backup/import.

Built for **Scaler × Wispr Flow Hackathon 2026** by **Shashwat Tripathi** (B.Tech CSE AI & ML, TCET Mumbai).
