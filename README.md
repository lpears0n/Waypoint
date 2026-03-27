# Waypoint MVP

Minimal route planner scaffold for hybrids and ICE cars. The app uses mock route options and deterministic scoring based on travel time, fuel use, tolls, and total trip cost.

## Stack

- Frontend: React + Vite + TypeScript
- Backend: Express + TypeScript
- Shared contracts: TypeScript workspace package

## Getting Started

```bash
npm install
npm run dev
```

- Frontend: `http://localhost:5173`
- Backend: `http://localhost:3001`

## Scripts

- `npm run dev` starts shared watch, API, and web app together
- `npm run build` builds all workspaces
- `npm run lint` runs TypeScript checks for all workspaces
- `npm run test` runs the backend deterministic scoring smoke test
