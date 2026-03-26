# Math Blitz

Full-stack scaffold for the Math Blitz real-time multiplayer arithmetic game.

## Stack

- Frontend: React 18 + Vite + React Router + Zustand
- Backend: FastAPI + WebSockets + SQLAlchemy + PostgreSQL

## Quick Start

### Backend

```bash
cd backend
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
uvicorn app.main:app --reload
```

### Frontend

```bash
cd frontend
npm install
npm run dev
```
