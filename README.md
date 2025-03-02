# MIRROR — Behavioral Intelligence Platform

🔮 **MIRROR** is a full-stack, privacy-first behavioral intelligence platform that correlates your passive digital telemetry footprints—listening habits, coding focus, calendar load, messaging latency—with active emotional baselines to generate statistical insights. 

The platform is structured as a Monorepo containing a Spring Boot 3.x backend and a React 19 + Vite frontend.

---

## 🛠️ Technology Stack

### Backend (`mirror-backend/`)
* **Core:** Spring Boot 3.4.0 (Java 17), Spring Security 6 (JWT RS256)
* **AI Layer:** Spring AI (Ollama Llama 3.2 local, Groq Llama 3.3 cloud failover)
* **Batch Analytics:** Spring Batch (Pearson correlation computations)
* **Data & Cache:** Spring Data JPA, PostgreSQL, Redis cache
* **Migrations:** Flyway Database Migrations
* **Generation:** iText 8 (Branded PDF exports), Server-Sent Events (SSE) stream summaries

### Frontend (`mirror-frontend/`)
* **Core:** React 19, TypeScript, Vite
* **Styling:** Vanilla CSS + Tailwind CSS v4
* **Visualization:** Recharts (Radar charts, Mood timeline areas, scatter grids)
* **SSE Client:** `@microsoft/fetch-event-source` (enables auth headers in streams)
* **Telemetry Parsers:** Client-side parsing (WhatsApp chat exports, Spotify JSON stream histories, GitHub events, iCal .ics files, Screen Time CSVs)

---

## 🔮 Core Features

1. **Client-Side Telemetry Parsers:** 100% private file parsing. Telemetry files (like WhatsApp chat exports or Spotify JSONs) are parsed entirely in the browser. Only hourly aggregates are sent to the database.
2. **AI Emotion Extraction:** Daily journal logs are encrypted at rest using AES-256. Spring AI extracts a 5-dimensional emotional baseline (Energy, Anxiety, Focus, Social Engagement, Optimism).
3. **Pearson Correlation Engine:** A Spring Batch job pairwise matches passive telemetry metrics with active emotional logs to resolve statistical correlations ($|r| > 0.4$ and $p < 0.05$).
4. **Proactive Burnout Warnings:** Runs daily to search for lag-based precursors of anxiety spikes or focus drops (e.g. late night Spotify streams matching low optimism logs two days later).
5. **Weekly Intelligence SSE Digests:** Streams weekly digests token-by-token using SSE. The reports can be downloaded as PDF files or received via email.
6. **Cognitive Archetype Profile:** Radar-mapped profile unlocking after 30 days of telemetry data.
7. **Privacy Hard Deletion:** Cascade purges all records (telemetry, journals, summaries) in under 5 seconds.

---

## 🚀 Get Started

### Prerequisites
* Java 17 JDK
* Node.js v18+ & npm
* Docker & Docker Compose

### 1. Spin up Databases
At the root of the project, run Docker Compose to launch PostgreSQL (port `5433`) and Redis (port `6379`):
```bash
docker-compose up -d
```

### 2. Configure Backend Environment (Optional)
By default, the backend runs on `http://localhost:8080` and looks for local Ollama on port `11434`. To use Groq cloud inference, supply your API key:
```bash
# Windows
set GROQ_API_KEY=gsk_your_key_here

# Linux/macOS
export GROQ_API_KEY="gsk_your_key_here"
```

### 3. Launch Backend
Navigate to `mirror-backend` and start the application:
```bash
cd mirror-backend
# To compile
mvn clean compile
# To run
mvn spring-boot:run
```

### 4. Launch Frontend
Navigate to `mirror-frontend`, install package dependencies, and start the Vite development server on `http://localhost:3000`:
```bash
cd mirror-frontend
npm install
npm run dev
```

*Note: Vite configuration automatically proxies all frontend requests from `/api` to the backend on `http://localhost:8080`.*

---

## 🔒 Privacy Design
No raw chats, browsing, or listening histories are stored. All files are scanned and aggregated client-side, discarding raw messaging contents, song titles, or event descriptions before data reaches the database.
