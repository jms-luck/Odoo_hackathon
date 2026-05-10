# Traveloop AI Starter

This repository contains a runnable starter implementation based on the flow described in `execution.md`.

## Structure

- `frontend/`: React + Vite client
- `backend/`: Node.js + Express API
- `infra/`: Azure IaC placeholder
- `docs/`: project documentation

## Quick Start

1. Copy `.env.example` to `.env` and fill values.
2. Install backend dependencies:
   - `cd backend`
   - `npm install`
3. Install frontend dependencies:
   - `cd ../frontend`
   - `npm install`
4. Run backend:
   - `cd ../backend`
   - `npm run dev`
5. Run frontend in a new terminal:
   - `cd ../frontend`
   - `npm run dev`

Frontend will call the backend at `http://localhost:4000` by default.
