# RideHub

RideHub is a full-stack, multimodal vehicle rental platform (scooties, bikes, cars) built for the Indian rental market with trust scores, digital inspections, HubX shopkeeper SaaS features, and Google Gemini 2.5 AI integration.

---

## Project Structure

```
rideHub/
├── frontend/                   # React 19 + TypeScript + Vite 8 + Tailwind CSS v4
│   ├── public/                 # Static media, icons, vehicle assets
│   ├── src/                    # Components, pages, context, hooks, store, types
│   ├── index.html              # Vite HTML entry
│   ├── vite.config.ts          # Dev server & /api proxy to backend (port 5000)
│   ├── package.json            # Frontend-specific dependencies
│   └── tsconfig.json           # Frontend TypeScript configuration
│
├── backend/                    # Node.js + Express 5 + TypeScript + Gemini 2.5 AI
│   ├── src/
│   │   ├── ai/                 # Gemini API client & multimodal prompt templates
│   │   ├── types/              # Backend AI schemas & interfaces
│   │   ├── config.ts           # Server and environment configuration
│   │   └── index.ts            # Express REST API & SSE streaming endpoints
│   ├── .env                    # Backend environment variables
│   ├── .env.example            # Example configuration
│   ├── package.json            # Backend-specific dependencies
│   └── tsconfig.json           # Backend TypeScript configuration
│
├── package.json                # Root monorepo workspace orchestrator
└── README.md
```

---

## Getting Started

### 1. Install Dependencies

You can install all dependencies from the root directory:

```bash
npm run install:all
```

Or install them individually:

```bash
# Frontend
cd frontend
npm install

# Backend
cd backend
npm install
```

---

### 2. Configure Environment

Copy `.env.example` in `backend/`:

```bash
cp backend/.env.example backend/.env
```

Default settings:
```env
PORT=5000
ALLOWED_ORIGIN=http://localhost:5173
GEMINI_API_KEY=your_gemini_api_key_here
GEMINI_MODEL=gemini-2.5-flash
AI_MODE=mock # 'live' (requires GEMINI_API_KEY) or 'mock'
MAX_IMAGES=6
MAX_IMAGE_MB=5
DAMAGE_CONFIDENCE_MIN=0.6
```

> **Note**: If `GEMINI_API_KEY` is empty, the backend runs in `AI_MODE=mock`, returning realistic fixtures with confidence scores and bounding boxes for seamless local testing.

---

### 3. Run the Application

#### Option A: Run Both Concurrently (Recommended)
From the root directory:
```bash
npm run dev
```
- Frontend starts at: `http://localhost:5173`
- Backend starts at: `http://localhost:5000`

#### Option B: Run Individually
```bash
# Start backend server
npm run dev:backend

# Start frontend dev server
npm run dev:frontend
```

---

## Scripts Reference

| Command | Action |
| --- | --- |
| `npm run dev` | Runs both backend and frontend concurrently |
| `npm run dev:frontend` | Starts only the Vite frontend dev server |
| `npm run dev:backend` | Starts only the Express tsx backend server |
| `npm run build:frontend` | Compiles and builds production frontend bundle |
| `npm run install:all` | Installs dependencies in both frontend and backend |
