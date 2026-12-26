# BolKhata — Voice-First Kirana Ledger

Voice-first counter ledger, micro-inventory, UPI QR billing, and banking-style statements for Indian neighborhood stores. Speak in Hinglish, Hindi (Devanagari), or English — BolKhata updates customer **udhaar**, **jama**, and **stock** together in the browser with **no backend required**.

## Run Locally

### With Docker
```bash
docker compose up --build
# Open http://localhost:3000
```

### Without Docker
Serve the folder with any static server (needed for mic permissions and clean SVG loading):
```bash
python3 -m http.server 3000
# Open http://localhost:3000
```

### Run Parser Tests
```bash
node tests/parser.test.js
```

## Honest Offline vs Cloud STT Architecture

| Layer | Where It Runs | Keys Required | Notes |
| --- | --- | --- | --- |
| **Ledger, Customers, Inventory, UPI QR, CSV/PDF** | 100% local in browser (`localStorage`) | None | Works fully offline after load |
| **Hinglish / Devanagari Parser (`parser.js`)** | 100% local in browser | None | Deterministic rule + fuzzy matcher |
| **Local Speech-to-Text** | Browser Web Speech API (`SpeechRecognition`) | None | Best in Chrome/Edge; browser may use its built-in speech service |
| **Sarvam Saaras v4 / Gemini AI (Optional)** | Direct browser BYOK call with automatic local fallback | Optional BYOK in Settings | Never commit keys; subject to provider CORS/rate limits (use a proxy for production) |

## Key Features

- **Multi-Page App (Hash Routing)**: `#home` (SaaS landing + live voice preview), `#counter` (voice ledger + inventory), `#reports` (1M/3M/6M/1Y/Custom analytics, CSV & A4 PDF statements, Tear-Ticket receipt), `#manual` (interactive 7-section bilingual SOP playbook), `#settings` (B2B profile, STT engine, Owner Voiceprint Lock), `#onboarding` (Phase 1 B2B merchant setup).
- **Bilingual EN / हिंदी Interface**: Instant toggle across every page, chart, modal, and SOP checklist.
- **Local Hinglish & Devanagari Parser (`parser.js`)**:
  - Multi-clause splitting with backward/forward verb sharing (`2 पैकेट दूध और आधा किलो चीनी कम करो`).
  - Full Indian compound numbers (`ek hazaar paanch sau` → `1500`), Hindi 0–99, fractions (`aadha`, `pav`, `sawa`, `dedh`, `dhai`, `paune do`, `teen pav`).
  - Unit normalization (`gram` → `kg`, `ml` → `litre`, `darjan` → `12 pcs`, `bori`/`katta` → `bag`).
  - Phonetic fuzzy matching (`Sures → Suresh Patil`, `Tata Namak → Tata Salt`) + confidence scoring.
- **Unified Voice Engine (`voice.js`)**:
  - Single-stream microphone pipeline with adaptive ambient noise calibration & speech-band VAD.
  - Tap-to-toggle or Push-to-Talk (`Spacebar` shortcut, slide left to cancel, `Escape` cancels).
  - Optional **Owner Voiceprint Lock** (3-sample pure-JS 32-dim spectral vector in `localStorage`, strictness presets, live similarity test) paired with a salted SHA-256 **Confirmation PIN** override for noisy shops.
    > *Honesty note:* Browser spectral voiceprint matching helps deter casual bystanders at the counter, but it is **not** cryptographic biometric authentication. Pair it with Push-to-Talk and a Confirmation PIN.
- **Offline UPI QR, WhatsApp & Banking-Style Reports (`reports.js`)**:
  - Pure-JS ISO/IEC 18004 QR generator (EC Level M, Versions 1–10) for instant `upi://pay` codes.
  - Pre-filled WhatsApp reminder links (`wa.me/91...`) in English, Hindi, or Hinglish.
  - Formula-safe UTF-8 CSV export (CWE-1236 mitigated) and A4 printable HTML/PDF statements for the full shop or individual customers.
- **Counter Safeguards**:
  1. Duplicate-name split picker (`"Kaunse Ramesh?"`)
  2. Missing-amount keypad modal (never saves ₹0)
  3. Manual New Entry drawer (customer with phone/landmark/opening balance or inventory item)
  4. 30-second duplicate-transaction guard with Force Save Anyway
  5. `send_reminder` voice intent opens UPI QR + WhatsApp modal directly
  6. Owner Voiceprint check + PIN override when enabled
  7. Spoken Hinglish readback + Web Audio chime + 8-second burning-fuse Undo toast

## Try These Commands (Mic, Typed Bar, or Demo Chips)
- `Ramesh Sharma ke 140 rupaye udhaar likho aur 2 packet doodh kam karo`
- `Ramesh ke 200 rupaye udhaar likho` → duplicate picker
- `Sunita ji ne 500 rupaye jama kiye aur aadha kilo cheeni stock se kam karo`
- `2 पैकेट दूध और आधा किलो चीनी कम करो` → Devanagari multi-item stock deduction
- `Suresh ke udhaar likho` → missing-amount keypad
- `Ramesh Sharma ko reminder bhejo` → opens UPI QR + WhatsApp modal
- `Ramesh Sharma ka hisaab dikhao` → expands history accordion

## Architecture
```text
index.html     Single-page multi-view shell (hash routes, accessible modals, bottom voice dock)
styles.css     Neo-brutalist warm cream + dark mode tokens, responsive layout, React Bits CSS ports
data-demo.js   10 customers, 10 items, rolling 12-month ledger (169 entries), 7 bilingual SOP sections
parser.js      Deterministic Hinglish/Devanagari NLP + fuzzy matching + confidence scoring
voice.js       Single-stream mic, VAD, Sarvam/Gemini BYOK adapters, spectral voiceprint & PIN
reports.js     Pure-JS ISO/IEC 18004 QR, UPI links, WA reminders, period analytics, CSV & A4 PDF
app.js         State store, hash router, charts, TearTicket, SwipeRow, FuseButton, VoicePill, UI wiring
assets/        logo.svg & favicon.svg
tests/         parser.test.js (52 assertions)
```

Built for **Scaler × Wispr Flow Hackathon 2026** by **Shashwat Tripathi** (B.Tech CSE AI & ML, TCET Mumbai).
