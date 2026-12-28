# AgriSense AI 🌾

**Voice-first Supply-Chain Loss & Price-Risk Forecasting PWA for Farmers**

Built for AgriTech Hackathon **Problem Statement 04: Supply-Chain Loss and Price-Risk Forecasting**.

![AgriSense AI — Statement 04 Overview](./statement_04_infographic.png)

## Architecture

```
                AGRISENSE AI
                     |
           +---------+---------+
           |                   |
           v                   v
      VOICE MODE           MANUAL MODE
           |                   |
           v                   v
     Voice Assistant      Forms & Dashboard
           |                   |
           +---------+---------+
                     |
                     v
               BACKEND API
                     |
        +------------+------------+
        |            |            |
        v            v            v
    FARMER DATA   BUYER DATA   MARKET DATA
        |            |            |
        +------------+------------+
                     |
                     v
              AI INTELLIGENCE
                     |
     +---------------+---------------+
     |               |               |
     v               v               v
 PRICE RISK     CROP LOSS       BUYER-SELLER
 FORECASTING    PREDICTION       MATCHING
     |               |               |
     +---------------+---------------+
                     |
                     v
             LOCATION SERVICES
                     |
                     v
               MAP DASHBOARD
                     |
                     v
            SMART RECOMMENDATION
```

## Key Features

- **3-Second Zero-Password Voice + Text Onboarding** — Speaks English, Tanglish, or Tamil; auto-extracts Name, District (with GPS fallback), Phone, and Main Crop.
- **Dual-Mode UI (Farmer Mode + Expert/FPO Mode)**
  - **Farmer Mode:** Traffic-light cards (*Best Plan / Safe Now / Avoid*), plain-language money ranges (*Worst / Most Likely / Best*), crate loss counts, Tamil/English audio read-aloud, WhatsApp share (`wa.me`), and one-tap call.
  - **Expert Mode:** Interactive live sliders (*Temp, Humidity, Arrival Surge, Hold Days*), supply-chain bottleneck risk pipeline, Recharts spoilage decay curve, P10–P90 price-risk fan chart, and net-profit bar comparison.
- **Live Weather Integration** — Uses the free **Open-Meteo API** (no API key) with offline caching fallback.
- **Interactive Map Dashboard** — **Leaflet + OpenStreetMap** showing Farmer pin, Mandis, Cold Storages, Buyers/FPOs, and risk-colored transport routes.
- **AI Buyer–Seller Matching** — Ranks nearby verified buyers & FPOs by net payout after transport cost and transit spoilage loss.
- **Installable PWA** — Includes `manifest.json`, SVG app icon, and service worker for mobile home-screen install.
- **Continuous Feedback Loop** — Farmers can log actual sold `₹/kg` in their saved history to refine future forecasts.

## ₹0 Free Tech Stack

- **Frontend / PWA:** React 19, Vite, TypeScript, Tailwind CSS v4
- **Charts & Maps:** Recharts, Leaflet + OpenStreetMap
- **Voice STT / TTS:** Browser Web Speech API (`en-IN` & `ta-IN`)
- **Weather:** Open-Meteo API
- **Icons:** Lucide React

## Run Locally

```bash
npm install
npm run dev
```

Open `http://localhost:5173/` in Chrome or Edge.

> **Note on Microphone Access:** Browsers allow microphone input only on `http://localhost` or **`https://`**. To use voice input on a mobile phone, deploy to **Vercel** or **Netlify** (both free tier with automatic HTTPS).
