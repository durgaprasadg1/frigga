# Lendbook frontend

React 19 + React Router (framework mode, SSR) + TanStack Query + React Hook Form + Zod + Tailwind CSS v4.

See the [root README](../README.md) for full setup. Quick reference:

```bash
cp .env.example .env     # set VITE_API_URL if the API is not on localhost:4000
npm install
npm run dev              # http://localhost:5173
npm test                 # Vitest + React Testing Library
npm run typecheck        # route types + tsc
npm run build && npm start
```
