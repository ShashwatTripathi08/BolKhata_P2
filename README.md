# BolKhata — Voice-First Shop Ledger

Voice-first credit ledger, stock tracker, receipts, UPI QR billing, and WhatsApp reminders for busy neighborhood shops. Runs straight in the browser with no backend server required.

## Run Locally

### With Docker
```bash
docker compose up --build
# Open http://localhost:3000
```

### Without Docker
Serve the folder with any static server (needed for microphone permissions):
```bash
python3 -m http.server 3000
# Open http://localhost:3000
```

### Run Parser & Voice Tests
```bash
node tests/parser.test.js
```

## Key Features (V3)

- **Clean Empty Start**: Opens with a blank ledger ready for your real store (`localStorage: bolkhata_v3`), plus an optional **Load Sample Shop** action in empty states and Settings.
- **3-Way Language Support (`English` | `Hinglish` | `हिंदी`)**: Switch anytime from the top bar or Settings. Pure plain English mode keeps every label, reminder, statement, and guide clear and jargon-free.
- **Soft Editorial Light & Dark Mode**: Warm ivory canvas with ambient pastel orbs in light mode, and a calm forest-obsidian dark theme.
- **Voice-First Counter (`#counter`)**:
  - Inline-editable store name, 3 watermarked summary tiles, and collapsible **Customer Credit Ledger** & **Store Inventory** bars (plus a side-by-side toggle).
  - Interactive **Spotlight Guided Tutorial** on first visit (replayable anytime via `? Tutorial`).
  - Left-swipe customer rows for **WhatsApp** & **Delete**.
  - Unified **Payment & Share** sheet: Quick Record Payment → UPI QR Code → Interactive Tear-to-Settle Receipt → WhatsApp Reminder → Customer PDF Statement.
  - Synchronous browser `SpeechRecognition` start in local mode (no conflicting dual `getUserMedia` capture), with friendly error prompts and optional BYOK Sarvam Saaras v4 / Gemini AI adapters.
- **Reports & Statements (`#reports`)**:
  - Right-side curved period wheel (`This Month`, `1M`, `3M`, `6M`, `1Y`, `All Time`, `Custom`).
  - Smooth dual-area **Credit vs Collected** trend chart, top customers, stock movement, interactive receipt preview, filterable ledger table, formula-safe CSV export, and printable A4 PDF statements.
- **Owner Guide (`#manual`)**:
  - Short, friendly 7-step playbook with persistent checklist progress and an **8-page printable PDF booklet** (7 dedicated step pages + Thank You page).
- **Owner Voiceprint Lock & PIN (`#settings`)**:
  - Optional 3-sample local spectral voice check with strictness presets and a salted SHA-256 4–6 digit PIN override for noisy counters.
    > *Note:* Browser spectral voiceprint matching helps deter casual taps, but it is **not** cryptographic biometric authentication. Pair it with a Confirmation PIN in loud shops.

## Architecture
```text
index.html     Multi-view shell (home, counter, reports, manual, settings, onboarding)
styles.css     Soft airy design system, ambient orbs, dark mode, responsive layout
data-demo.js   Clean emptySeed(), optional sample seed(), trilingual SOP_SECTIONS
parser.js      Pure English, Hinglish & Devanagari NLP parser + fuzzy matcher
voice.js       Synchronous local SpeechRecognition + BYOK Sarvam/Gemini + voiceprint & PIN
reports.js     Pure-JS ISO/IEC 18004 UPI QR, WA reminders, analytics, CSV, statements & 8-page manual PDF
app.js         State store, hash router, 4-scene reel, OptionWheel, dual-area chart, Spotlight tour
assets/        logo.svg & favicon.svg
tests/         parser.test.js
```

Built for **Scaler × Wispr Flow Hackathon 2026** by **Shashwat Tripathi** (B.Tech CSE AI & ML, TCET Mumbai).
